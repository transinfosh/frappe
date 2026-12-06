import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createContext, runInContext } from "node:vm";

const source = readFileSync(new URL("./script_manager.js", import.meta.url), "utf8");

test("form instances run their initialization and share event registrations", async () => {
	const form = { handlers: {} };
	const context = createContext({
		window: {},
		$: {
			extend: Object.assign,
			each: (items, callback) => items.forEach((item, index) => callback(index, item)),
		},
		frappe: {
			provide() {},
			ui: { form },
			get_doc() {},
			after_server_call: () => Promise.resolve(),
			run_serially: async (tasks) => {
				for (const task of tasks) await task();
			},
		},
	});
	runInContext(source, context);

	const meta = {
		name: "Example",
		__js: `
			const current = cur_frm;
			current.initialized = true;
			frappe.ui.form.on("Example", "validate", () => current.validated++);
		`,
		__custom_js: 'frappe.ui.form.on("Example", "validate", (frm) => frm.customValidated++);',
	};
	const setup = (inForm, formMeta = meta) => {
		const frm = {
			meta: formMeta,
			doctype: "Example",
			in_form: inForm,
			in_dialog: !inForm,
			validated: 0,
			customValidated: 0,
			events: {},
			fields: [],
		};
		context.cur_frm = frm;
		frm.script_manager = new form.ScriptManager({ frm });
		frm.script_manager.setup();
		return frm;
	};

	const embedded = setup(false);
	const standard = setup(true);
	assert.equal(embedded.initialized, true);
	assert.equal(standard.initialized, true);
	assert.equal(form.handlers.Example.validate.length, 2);

	for (const frm of [embedded, standard]) {
		await frm.script_manager.trigger("validate");
		assert.equal(frm.validated, 1);
		assert.equal(frm.customValidated, 1);
		assert.equal(typeof frm.events.validate, "function");
	}

	meta.__custom_js = 'frappe.ui.form.on("Example", "validate", (frm) => frm.customValidated += 2);';
	const updated = setup(true);
	await updated.script_manager.trigger("validate");
	assert.equal(updated.customValidated, 2);
	assert.equal(form.handlers.Example.validate.length, 2);

	const reloaded = setup(true, { ...meta });
	await reloaded.script_manager.trigger("validate");
	assert.equal(reloaded.validated, 1);
	assert.equal(form.handlers.Example.validate.length, 2);
});
