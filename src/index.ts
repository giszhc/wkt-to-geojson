import {parsePoint, splitGroups} from './helpers';
import type {Geometry} from './types';

export function wktToGeoJSON(input: string): Geometry {
    const wkt = normalizeWkt(input);

    const {type, body} = parseWktHeader(wkt);

    switch (type) {
        case 'POINT':
            return {type: 'Point', coordinates: parsePoint(body)};

        case 'MULTIPOINT':
            return {
                type: 'MultiPoint',
                coordinates: parseMultiPoint(body)
            };

        case 'LINESTRING':
            return {
                type: 'LineString',
                coordinates: body.split(',').map(parsePoint)
            };

        case 'MULTILINESTRING':
            return {
                type: 'MultiLineString',
                coordinates: splitGroups(body).map(g =>
                    g.split(',').map(parsePoint)
                )
            };

        case 'POLYGON':
            return {
                type: 'Polygon',
                coordinates: splitGroups(body).map(r =>
                    r.split(',').map(parsePoint)
                )
            };

        case 'MULTIPOLYGON':
            return {
                type: 'MultiPolygon',
                coordinates: splitGroups(body).map(poly =>
                    splitGroups(poly).map(r =>
                        r.split(',').map(parsePoint)
                    )
                )
            };
        case 'GEOMETRYCOLLECTION':
            return {
                type: 'GeometryCollection',
                geometries: splitGeometries(body).map(wktToGeoJSON)
            };
        default:
            throw new Error(`不支持的 WKT 类型: ${type}`);
    }
}

/* ================= 工具函数 ================= */

function splitGeometries(text: string): string[] {
    const result: string[] = [];

    let level = 0;
    let start = -1;

    for (let i = 0; i < text.length; i++) {
        const c = text[i];

        // 找到一个 geometry 的起点（字母）
        if (start === -1 && /[A-Za-z]/.test(c)) {
            start = i;
        }

        if (c === '(') {
            level++;
        } else if (c === ')') {
            level--;
        }

        // 一个 geometry 结束的判定
        if (start !== -1 && level === 0 && c === ')') {
            const geom = text.slice(start, i + 1).trim();
            if (geom) {
                result.push(geom);
            }
            start = -1;
        }
    }

    return result;
}

function parseMultiPoint(text: string): number[][] {
    // 同时兼容：
    // MULTIPOINT(10 10, 20 20)
    // MULTIPOINT((10 10), (20 20))
    if (text.includes('(')) {
        return splitGroups(text).map(parsePoint);
    }
    return text.split(',').map(parsePoint);
}

function parseWktHeader(wkt: string): {
    type: string;
    body: string;
} {
    // 去掉首尾空白
    wkt = wkt.trim();

    // 匹配：
    // POINT (10 10)
    // POINT(10 10)
    // MULTIPOLYGON ( ((...)), ((...)) )
    const match = wkt.match(/^([A-Z]+)\s*\((.*)\)$/i);

    if (!match) {
        throw new Error(`非法 WKT 格式: ${wkt}`);
    }

    return {
        type: match[1].toUpperCase(),
        body: match[2]
    };
}
function normalizeWkt(wkt: string): string {
    return wkt
        .trim()
        // 把所有换行、tab 变成普通空格
        .replace(/[\r\n\t]+/g, ' ')
        // 连续多个空格压缩成一个
        .replace(/\s+/g, ' ')
        // 处理 TYPE( 这种情况
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')')
        // 处理 , 后面的空白
        .replace(/,\s+/g, ',');
}

// 测试用例：
// console.log(JSON.stringify(wktToGeoJSON('POINT (10 10)')));
// console.log(JSON.stringify(wktToGeoJSON('POINT (10 10 5)')));
// console.log(JSON.stringify(wktToGeoJSON('POINT (10 10 5 7)')));
//
// console.log(JSON.stringify(wktToGeoJSON('MULTIPOINT (10 10, 20 20, 30 30)')));
// console.log(JSON.stringify(wktToGeoJSON('MULTIPOINT ((10 10), (20 20), (30 30))')));
// console.log(JSON.stringify(wktToGeoJSON('MULTIPOINT (10 10 1, 20 20 2)')));
//
// console.log(JSON.stringify(wktToGeoJSON('LINESTRING (10 10, 20 20, 30 10)')));
// console.log(JSON.stringify(wktToGeoJSON('LINESTRING (10 10 0, 20 20 5, 30 10 2)')));
//
// console.log(JSON.stringify(wktToGeoJSON('MULTILINESTRING ((10 10, 20 20), (30 30, 40 40, 50 30)')));
// console.log(JSON.stringify(wktToGeoJSON('MULTILINESTRING ((10 10 1, 20 20 2), (30 30 3, 40 40 4))')));
//
// console.log(JSON.stringify(wktToGeoJSON('POLYGON ((0 0, 10 0, 10 10, 0 0))')));
// console.log(JSON.stringify(wktToGeoJSON('POLYGON ((0 0, 20 0, 20 20, 0 0), (5 5, 5 10, 10 10, 5 5))')));
// console.log(JSON.stringify(wktToGeoJSON('POLYGON ((0 0 0, 10 0 0, 10 10 5, 0 0 0))')));
//
// console.log(JSON.stringify(wktToGeoJSON('MULTIPOLYGON (((0 0, 10 0, 10 10, 0 0)), ((20 20, 30 20, 30 30, 20 20)))')));
// console.log(JSON.stringify(wktToGeoJSON('MULTIPOLYGON (((0 0 0, 20 0 0, 20 20 5, 0 0 0), (5 5 1, 5 10 1, 10 10 1, 5 5 1)), ((30 30 2, 40 30 2, 40 40 2, 30 30 2)))')));
//
// console.log(JSON.stringify(wktToGeoJSON('GEOMETRYCOLLECTION (POINT (10 10),LINESTRING (20 20, 30 30),POLYGON ((0 0, 10 0, 10 10, 0 0)))')));
// console.log(JSON.stringify(wktToGeoJSON('GEOMETRYCOLLECTION (MULTIPOINT (10 10 1, 20 20 2), MULTILINESTRING ((0 0, 5 5), (10 10, 15 15)), MULTIPOLYGON (((0 0, 10 0, 10 10, 0 0))))')));
