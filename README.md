# Wangdu in 3D · 三维望都

**[Open it · 打开看看](https://wangdu.getmuyu.com)**

A 3D model of Wangdu (望都), a county town in Hebei, China, that runs in the browser. Ride a bike, fly, take the train or follow a tour, in English or Chinese. Built with [Three.js](https://threejs.org), inspired by Roy Tan's [Singapore in 3D](https://sg3d.chazrt.com). Its siblings are [Paris](https://github.com/gengwg/paris3d), [Budapest](https://github.com/gengwg/budapest3d), [Oslo](https://github.com/gengwg/oslo3d), [Geneva](https://github.com/gengwg/geneva3d), [Warsaw](https://github.com/gengwg/warsaw3d), [Fremont](https://github.com/gengwg/fremont3d) and [Baoding](https://github.com/gengwg/baoding3d).

河北望都县城的浏览器三维漫游：骑车、飞行、坐火车或跟着导览看，可切换中英文。

## Run · 运行

No build step. Serve `site/` with any static server:

```bash
cd site && python3 -m http.server 8123
```

Merging to `main` deploys to GitHub Pages. For Cloudflare, run `npx wrangler deploy`.

Three.js and the fonts load from public CDNs, so it needs an internet connection.

## Files · 文件

| Path | What it is |
| :--- | :--- |
| `site/js/places.js`, `site/js/i18n.js` | Place notes and sources, English text |
| `site/js/city.js` | Ground, streets, railway, buildings |
| `site/js/landmarks.js` | Hand-made landmarks |
| `site/js/life.js` | Trees, lamps, traffic, people, trains |
| `site/js/sky.js`, `site/js/tex.js`, `site/js/audio.js` | Sky and weather, painted textures, synthesised sound |
| `data/` | OpenStreetMap extracts and the Overpass queries that made them |
| `tools/build-city.mjs` | Turns `data/*.json` into `site/city.json`: `node tools/build-city.mjs` |

## What is real · 哪些是真的

Streets, building outlines, railways, water and names come from OpenStreetMap. Building heights, facades, roof colours, shop signs, people and traffic are estimated or illustrative, and so are several landmarks. The place cards say which.

街道、房屋轮廓、铁路、水系和地名来自 OpenStreetMap。楼高、外观、招牌、行人车辆和部分地标样式是推测或示意，地点卡片上有注明。

## Licence · 许可

Code: [MIT](LICENSE).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). `data/*.json` and `site/city.json` are available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
