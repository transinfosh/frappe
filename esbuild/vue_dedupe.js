module.exports = function vue_dedupe(app_root) {
	const resolving = Symbol("vue-dedupe");

	return {
		name: "vue-dedupe",
		setup(build) {
			build.onResolve({ filter: /^(vue$|@vue\/)/ }, async (args) => {
				if (args.pluginData === resolving) return;

				// Linked component sources resolve from their real path by default.
				// Use the consuming app so the components share its Vue runtime.
				const result = await build.resolve(args.path, {
					resolveDir: app_root,
					kind: args.kind,
					pluginData: resolving,
				});
				if (result.pluginData === resolving) result.pluginData = args.pluginData;
				return result;
			});
		},
	};
};
