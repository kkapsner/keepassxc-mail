const child_process = require("child_process");
const process = require("process");
const path = require("path");

const fs = require("fs");

class ModifiedFile {
	restored = false;
	static files = new Map();
	static async construct(filePath){
		if (filePath in this.files){
			return this.files.get(filePath);
		}
		
		const file = new ModifiedFile();
		this.files.set(filePath, file);
		file.filePath = filePath;
		file.originalContentPath = filePath + ".omjs";
		file.content = await fs.promises.readFile(filePath, {encoding: "utf-8"});
		file.modifiedContent = file.content;
		await fs.promises.rename(filePath, file.originalContentPath);
		await fs.promises.writeFile(filePath, file.modifiedContent, {encoding: "utf-8"});
		return file;
	}
	static async restoreAll(){
		return Promise.all(Array.from(this.files.values()).map(async function(modifiedFile){
			console.log("restoring", modifiedFile.filePath);
			await modifiedFile.restore();
		}));
	}
	
	async replace(search, replace){
		this.modifiedContent = this.modifiedContent.replace(search, replace);
		await fs.promises.writeFile(this.filePath, this.modifiedContent, {encoding: "utf-8"});
		return this;
	}
	
	async restore(){
		if (this.restored){
			return;
		}
		
		await fs.promises.rm(this.filePath);
		await fs.promises.rename(this.originalContentPath, this.filePath);
	}
}

function leftPad(number, size){
	const str = number.toFixed(0);
	const missing = size - str.length;
	if (missing <= 0){
		return str;
	}
	return "0".repeat(missing) + str;
}

function updateVersion(version){
	const parts = version.split(".");
	if (parts.length < 2){
		parts[1] = "0";
	}
	const now = new Date();
	const date = `${now.getFullYear()}${leftPad(now.getMonth() + 1, 2)}${leftPad(now.getDate(), 2)}`;
	if (parts.length < 3 || parts[2] !== date){
		parts[2] = date;
		parts[3] = "0";
	}
	else {
		if (parts.length < 4){
			parts[3] = "0";
		}
		else {
			parts[3] = (parseInt(parts[3], 10) + 1).toFixed(0);
		}
	}
	return parts.join(".");
}

async function updateImports(filePath, version){
	console.log("Updating imports in", filePath);
	return await (await ModifiedFile.construct(filePath)).replace(
		/((?:^|[\n\r;])\s*import\s+[\s{}a-zA-Z0-9_,]+\s+from\s+"\.[a-zA-Z0-9/._-]+)\??[0-9.]*";/g,
		`$1?${version}";`
	);
}

async function updateAllImports(folder, version){
	return Promise.all(
		(await fs.promises.readdir(folder, {recursive: true, withFileTypes: true})).filter(function(fileInfo){
			return !fileInfo.isDirectory();
		}).map(async function(fileInfo){
			const filePath = path.join(fileInfo.parentPath, fileInfo.name);
			return await updateImports(filePath, version);
		})
	);
}

async function run(){
	"use strict";
	
	const baseFolder = path.join(__dirname, "..");
	const outputFolder = path.join(baseFolder, "mail-ext-artifacts");
	try {
		await fs.promises.access(outputFolder, fs.constants.F_OK);
	}
	catch (e){
		if (e.code === "ENOENT"){
			await fs.promises.mkdir(outputFolder);
		}
		else {
			throw e;
		}
	}
	
	const manifest = require("../manifest.json");
	console.log("updating version");
	manifest.version = updateVersion(manifest.version);
	console.log("... new:", manifest.version);
	await updateAllImports(path.join(baseFolder, "experiment", "modules"), manifest.version);
	const idFiles = await Promise.all(
		["implementation.js", path.join("modules", "extension.sys.js")].map(f => ModifiedFile.construct(path.join(baseFolder, "experiment", f)))
	);
	let lastId = "keepassxc-mail@keepassxc.org";
	for (let build of [
		{
			name: "keepassxc-mail-legacy",
			id: "keepassxc-mail@kkapsner.de"
		},
		{
			name: "keepassxc-mail",
			id: "keepassxc-mail@keepassxc.org"
		}
	]){
		console.log("creating", build.name);
		manifest.name = build.name;
		manifest.browser_specific_settings.gecko.id = build.id;
		console.log("updating manifest.json");
		await fs.promises.writeFile(
			path.join(baseFolder, "manifest.json"),
			JSON.stringify(manifest, undefined, "\t"),
			{encoding: "utf-8"}
		);
		
		await Promise.all(idFiles.map(f => f.replace(lastId, build.id)));
		
		const fileName = `${manifest.browser_specific_settings.gecko.id}-${manifest.version}.xpi`.replace(/\s+/g, "-");
		const filePath = path.join(outputFolder, fileName);
		try {
			await fs.promises.unlink(filePath);
		}
		catch (e){}
		
		const exclude = [
			"experiment/*.omjs", "experiment/modules/*.omjs", "experiment/modules/**/*.omjs",
			"mail-ext-artifacts/", "mail-ext-artifacts/*",
			"versions/*",
			"crowdin.yml",
			"README.md",
			"node_modules/*", ".*", "**/.*", "package*", "src/"];
		
		const args = ["-r", filePath, "./", "--exclude", ...exclude];
		
		process.chdir(baseFolder);
		
		await new Promise(function(resolve){
			const zipProcess = child_process.spawn("zip", args, {stdio: "inherit"});
			zipProcess.on("exit", resolve);
		});
		lastId = build.id;
	}
	
	await ModifiedFile.restoreAll();
}

run();
