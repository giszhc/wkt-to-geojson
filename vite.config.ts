import {defineConfig} from 'vite'

export default defineConfig({
    build: {
        lib: {
            entry: 'src/index.ts',
            name: 'WKToGeoJSON',
            fileName: 'wkt-to-geojson',
            formats: ['es']
        }
    }
})
