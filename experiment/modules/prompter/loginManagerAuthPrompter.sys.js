/* globals Services, Ci */
import { initPromptFunctions, registerPromptFunctions } from "./utils.sys.js";
// https://searchfox.org/comm-central/source/mozilla/toolkit/components/passwordmgr/LoginManagerAuthPrompter.sys.mjs
import { LoginManagerAuthPrompter } from "resource://gre/modules/LoginManagerAuthPrompter.sys.mjs";
import { AppConstants } from "resource://gre/modules/AppConstants.sys.mjs";

const promptFunctions = [
	{
		name: "asyncPromptPassword",
		isAsync: true,
		promptType: "promptPassword",
		titleIndex: 0,
		textIndex: 1,
		realmIndex: 2,
		savePasswordIndex: 3,
		savePasswordValue: Ci.nsIAuthPrompt.SAVE_PASSWORD_NEVER,
		passwordObjectIndex: 4,
		createReturnValue: Services.vc.compare(AppConstants.MOZ_APP_VERSION, "148.0a1") >= 0 && function(credentials){
			return {
				ok: !!credentials,
				password: credentials? credentials.password: ""
			};
		},
	},
	{
		name: "asyncPromptUsernameAndPassword",
		isAsync: true,
		promptType: "promptUserAndPass",
		titleIndex: 0,
		textIndex: 1,
		realmIndex: 2,
		savePasswordIndex: 3,
		savePasswordValue: Ci.nsIAuthPrompt.SAVE_PASSWORD_NEVER,
		usernameObjectIndex: 4,
		passwordObjectIndex: 5,
		createReturnValue: Services.vc.compare(AppConstants.MOZ_APP_VERSION, "148.0a1") >= 0 && function(credentials){
			return {
				ok: !!credentials,
				username: credentials? credentials.login: "",
				password: credentials? credentials.password: ""
			};
		},
	},
	{
		name: "promptAuth",
		channelIndex: 0,
		authInfoIndex: 2,
	},
	// asyncPromptAuth not implemented because it's special return value and I do not know if it is even used
	// {
	// 	name: "asyncPromptAuth",
	// 	channelIndex: 0,
	// 	authInfoIndex: 4,
	// },
	{
		name: "prompt",
		promptType: "promptPassword",
		titleIndex: 0,
		textIndex: 1,
		realmIndex: 2,
		savePasswordIndex: 3,
		savePasswordValue: Ci.nsIAuthPrompt.SAVE_PASSWORD_NEVER,
		passwordObjectIndex: 5,
	},
];
initPromptFunctions(promptFunctions, LoginManagerAuthPrompter.prototype, "LoginManagerAuthPrompter");
registerPromptFunctions(promptFunctions);