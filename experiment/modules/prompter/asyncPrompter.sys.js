/* globals Ci*/
import { initPromptFunctions, registerPromptFunctions } from "./utils.sys.js";

// https://searchfox.org/comm-central/source/mailnews/base/src/MsgAsyncPrompter.sys.mjs
import { MsgAuthPrompt } from "resource:///modules/MsgAsyncPrompter.sys.mjs";

const promptFunctions = [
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
	{
		name: "promptUsernameAndPassword",
		promptType: "promptUserAndPass",
		titleIndex: 0,
		textIndex: 1,
		realmIndex: 2,
		savePasswordIndex: 3,
		savePasswordValue: Ci.nsIAuthPrompt.SAVE_PASSWORD_NEVER,
		usernameObjectIndex: 4,
		passwordObjectIndex: 5,
	},
	{
		name: "promptPassword",
		promptType: "promptPassword",
		titleIndex: 0,
		textIndex: 1,
		realmIndex: 2,
		savePasswordIndex: 3,
		savePasswordValue: Ci.nsIAuthPrompt.SAVE_PASSWORD_NEVER,
		passwordObjectIndex: 4,
	},
	{
		name: "promptPassword2",
		promptType: "promptPassword",
		titleIndex: 0,
		textIndex: 1,
		passwordObjectIndex: 2,
		savePasswordIndex: 4,
	},
	{
		name: "promptAuth",
		promptType: "promptUserAndPass",
		channelIndex: 0,
		authInfoIndex: 2,
		savePasswordIndex: 4,
	},
];
initPromptFunctions(promptFunctions, MsgAuthPrompt.prototype, "MsgAuthPrompt");
registerPromptFunctions(promptFunctions);