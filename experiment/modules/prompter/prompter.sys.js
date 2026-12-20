import { initPromptFunctions, registerPromptFunctions } from "./utils.sys.js";

// https://searchfox.org/comm-central/source/mozilla/toolkit/components/prompts/src/Prompter.sys.mjs
import { Prompter } from "resource://gre/modules/Prompter.sys.mjs";
const promptFunctions = [
	{
		name: "promptUsernameAndPassword",
		promptType: "promptUserAndPass",
		titleIndex: 1,
		textIndex: 2,
		usernameObjectIndex: 3,
		passwordObjectIndex: 4,
	},
	{
		name: "promptUsernameAndPasswordBC",
		promptType: "promptUserAndPass",
		titleIndex: 2,
		textIndex: 3,
		usernameObjectIndex: 4,
		passwordObjectIndex: 5,
	},
	{
		name: "asyncPromptUsernameAndPassword",
		isAsync: true,
		promptType: "promptUserAndPass",
		titleIndex: 2,
		textIndex: 3,
		createReturnValue: function(credentials){
			return {
				ok: !!credentials,
				user: credentials? credentials.login: "",
				pass: credentials? credentials.password: ""
			};
		},
	},
	{
		name: "promptPassword",
		promptType: "promptPassword",
		titleIndex: 1,
		textIndex: 2,
		passwordObjectIndex: 3,
	},
	{
		name: "promptPasswordBC",
		promptType: "promptPassword",
		titleIndex: 2,
		textIndex: 3,
		passwordObjectIndex: 4,
	},
	{
		name: "asyncPromptPassword",
		isAsync: true,
		promptType: "promptPassword",
		titleIndex: 2,
		textIndex: 3,
		passwordObjectIndex: 4,
		createReturnValue: function(credentials){
			return {
				ok: !!credentials,
				password: credentials? credentials.password: ""
			};
		},
	},
	{
		name: "promptAuth",
		promptType: "promptUserAndPass",
		channelIndex: 1,
		authInfoIndex: 3,
	},
	{
		name: "promptAuthBC",
		promptType: "promptUserAndPass",
		channelIndex: 2,
		authInfoIndex: 4,
	},
	{
		name: "asyncPromptAuth",
		promptType: "promptUserAndPass",
		channelIndex: 2,
		authInfoIndex: 4,
	},
];
initPromptFunctions(promptFunctions, Prompter.prototype, "Prompter");
registerPromptFunctions(promptFunctions);