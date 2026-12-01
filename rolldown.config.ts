import {defineConfig, type RolldownOptions} from 'rolldown';
import {dts} from 'rolldown-plugin-dts';
import packageJSON from './package.json' with {type: 'json'};

const name = 'maplibre-gl-geocoder';

const dtsBundle: RolldownOptions = {
    input: {[name]: 'lib/index.ts'},
    output: {
        dir: 'dist',
        format: 'es',
    },
    external: [...Object.keys(packageJSON.dependencies), ...Object.keys(packageJSON.peerDependencies)],
    plugins: [dts({dtsOnly: true, generator: 'oxc'})],
};

const bundle: RolldownOptions = {
    input: 'lib/index.ts',
    platform: 'browser',
    output: [
        {
            file: `dist/${name}.js`,
            format: 'umd',
            sourcemap: true,
            name: 'MaplibreGeocoder',
        },
        {
            file: `dist/${name}.mjs`,
            format: 'es',
            sourcemap: true,
        },
    ],
};

const config: RolldownOptions[] = defineConfig([bundle, dtsBundle]);

export default config;
