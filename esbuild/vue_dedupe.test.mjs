import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import esbuild from "esbuild";
import vue_dedupe from "./vue_dedupe.js";

function write(root, file, contents) {
	const target = path.join(root, file);
	fs.mkdirSync(path.dirname(target), { recursive: true });
	fs.writeFileSync(target, contents);
}

function install_vue(root, version) {
	write(root, "node_modules/vue/package.json", JSON.stringify({ name: "vue", version }));
	write(root, "node_modules/vue/index.js", 'export { runtime } from "@vue/runtime-core";');
	write(root, "node_modules/@vue/runtime-core/index.js", `export const runtime = "${version}";`);
}

for (const local_vue of [true, false]) {
	test(`linked source uses consumer Vue with ${local_vue ? "local" : "nodePaths"} Vue available`, async (t) => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), "vue-dedupe-"));
		t.after(() => fs.rmSync(root, { recursive: true, force: true }));
		const consumer = path.join(root, "consumer");
		const shared = path.join(root, "shared");
		const fallback = path.join(root, "fallback");
		install_vue(consumer, "3.5.40");
		install_vue(fallback, "3.5.43");
		if (local_vue) install_vue(shared, "3.5.42");

		write(shared, "index.js", `
			export { runtime as sharedVue } from "vue";
			export { runtime as sharedRuntime } from "@vue/runtime-core";
		`);
		fs.symlinkSync(shared, path.join(consumer, "node_modules/shared"), "dir");
		write(consumer, "index.js", `
			export { runtime as consumerVue } from "vue";
			export { sharedVue, sharedRuntime } from "shared";
		`);

		const build = (plugins) => esbuild.build({
			absWorkingDir: root,
			entryPoints: ["consumer/index.js"],
			bundle: true,
			write: false,
			metafile: true,
			nodePaths: [path.join(fallback, "node_modules")],
			plugins,
		});
		const vue_inputs = ({ metafile }) =>
			Object.keys(metafile.inputs).filter((input) => /\/node_modules\/(vue|@vue)\//.test(input)).sort();
		const expected = [
			"consumer/node_modules/@vue/runtime-core/index.js",
			"consumer/node_modules/vue/index.js",
		];
		const other = local_vue ? "shared" : "fallback";
		assert.deepEqual(vue_inputs(await build([])), [
			...expected,
			`${other}/node_modules/@vue/runtime-core/index.js`,
			`${other}/node_modules/vue/index.js`,
		]);
		assert.deepEqual(vue_inputs(await build([vue_dedupe(consumer)])), expected);
	});
}
