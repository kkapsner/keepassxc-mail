/* globals Services */
import { waitForPromise } from "../wait.sys.js";
import { requestCredentials } from "../credentials.sys.js";
import { log }  from "../log.sys.js";
import { getCredentialInfoFromStrings, getCredentialInfoFromStringsAndProtocol } from "../dialogStrings.sys.js";
import { addSetup } from "../setup.sys.js";

export function registerPromptFunctions(promptFunctions){
	addSetup({
		setup: function(){
			promptFunctions.forEach(function(promptFunction){
				promptFunction.object[promptFunction.name] = promptFunction.replacement;
			});
		},
		shutdown: function(){
			promptFunctions.forEach(function(promptFunction){
				promptFunction.object[promptFunction.name] = promptFunction.original;
			});
		}
	});
}

function createPromptDataFunctions(promptFunction){
	const promptDataFunctions = [];
	if (promptFunction.dataFunction){
		promptDataFunctions.push(promptFunction.dataFunction);
	}
	if (promptFunction.hasOwnProperty("realmIndex")){
		promptDataFunctions.push(function(args){
			const realm = args[promptFunction.realmIndex];
			try {
				const uri = Services.io.newURI(realm);
				const protocol = uri.scheme === "mailbox"? "pop3": uri.scheme;
				const realmLogin = uri.username;
				const realmHost = protocol + "://" + uri.displayHostPort;
				// realm data provides the correct protocol but may have wrong server name
				const {host: stringHost, login: stringLogin, mayAddProtocol} = getCredentialInfoFromStringsAndProtocol(
					args[promptFunction.titleIndex],
					args[promptFunction.textIndex],
					protocol
				);
				return {
					mayAddProtocol,
					protocol,
					host: stringHost || realmHost,
					login: stringLogin || decodeURIComponent(realmLogin),
					realm,
				};
			}
			catch (error){
				log("Error retrieving realm data from", args, error);
				return false;
			}
		});
	}
	if (promptFunction.hasOwnProperty("titleIndex")){
		promptDataFunctions.push(function(args){
			return getCredentialInfoFromStrings(
				args[promptFunction.titleIndex],
				args[promptFunction.textIndex]
			);
		});
	}
	if (promptFunction.hasOwnProperty("authInfoIndex")){
		if (promptFunction.hasOwnProperty("channelIndex")){
			promptDataFunctions.push(function(args){
				const authInfo = args[promptFunction.authInfoIndex];
				const channel = args[promptFunction.channelIndex];
				return {
					host: `${channel.URI.scheme}://${channel.URI.displayHostPort}`,
					login: authInfo.username,
					realm: authInfo.realm,
				};
			});
		}
		else {
			log("Invalid prompt function definition: authInfoIndex always needs a channelIndex", promptFunction);
		}
	}
	return promptDataFunctions;
}

function initPromptFunction(promptFunction, object, objectName){
	promptFunction.object = object;
	promptFunction.objectName = objectName;
	promptFunction.promptDataFunctions = createPromptDataFunctions(promptFunction);
	promptFunction.loginChangeable = promptFunction.promptType === "promptUserAndPass";
	promptFunction.original = object[promptFunction.name];
	
	if (!promptFunction.original){
		log("Unable to find", promptFunction.name, "in", objectName);
		promptFunction.replacement = promptFunction.original;
		return;
	}
	
	if (!promptFunction.setCredentials){
		if (promptFunction.hasOwnProperty("authInfoIndex")){
			promptFunction.setCredentials = function(args, login, password){
				const authInfo = args[promptFunction.authInfoIndex];
				authInfo.username = login;
				authInfo.password = password;
			};
		}
		else if (promptFunction.hasOwnProperty("passwordObjectIndex")){
			promptFunction.setCredentials = function(args, login, password){
				if (promptFunction.hasOwnProperty("usernameObjectIndex")){
					args[promptFunction.usernameObjectIndex].value = login;
				}
				args[promptFunction.passwordObjectIndex].value = password;
			};
		}
		
	}
	
	if (!promptFunction.setCredentials && !promptFunction.createReturnValue){
		log("Invalid prompt function definition: no method to set or return the result defined", promptFunction);
		promptFunction.replacement = promptFunction.original;
		return;
	}
	
	const changedFunction = async function changedFunction(...args){
		if (promptFunction.hasOwnProperty("savePasswordIndex")){
			if (promptFunction.hasOwnProperty("savePasswordValue")){
				args[promptFunction.savePasswordIndex] = promptFunction.savePasswordValue;
			}
			else {
				args[promptFunction.savePasswordIndex].value = false;
			}
		}
		
		const data = promptFunction.promptDataFunctions.reduce((data, func) => {
			if (!data){
				return func.call(this, args);
			}
			return data;
		}, false);
		if (data){
			const { credentials } = await requestCredentials({
				openChoiceDialog: true,
				host: data.host,
				login: data.login,
				loginChangeable: promptFunction.loginChangeable,
			});
			if (credentials.length === 1){
				if (promptFunction.setCredentials){
					promptFunction.setCredentials(args, credentials[0].login, credentials[0].password);
				}

				if (promptFunction.createReturnValue){
					return promptFunction.createReturnValue(credentials[0]);
				}
				return true;
			}
			if (data.mayAddProtocol && promptFunction.hasOwnProperty("titleIndex")){
				args[promptFunction.titleIndex] += ` (${data.protocol})`;
			}
		}
		const ret = promptFunction.original.call(this, ...args);
		return ret;
	};
	
	promptFunction.replacement = promptFunction.isAsync? changedFunction: function(...args){
		return waitForPromise(changedFunction.call(this, ...args), false);
	};
}

export function initPromptFunctions(promptFunctions, object, objectName){
	promptFunctions.forEach(function(promptFunction){
		initPromptFunction(promptFunction, object, objectName);
	});
}