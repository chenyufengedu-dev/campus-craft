# 大学无限合成

把两个大学生活元素拖到一起，合成一个新梗。早八 + 咖啡 = 续命，看看你的大学会走向哪个结局。

![游戏截图](assets/cover.png)

- 220 种元素、236 条配方、13 种大学结局、26 个隐藏梗
- 拖拽或点选都能玩，电脑和手机都适配
- 昼夜场景、连击、奖状墙、可保存的大学人格报告
- 再也合不出新东西的卡会标“合完”；连着合不出来，老猫学长会主动给提示
- 纯静态网页：没有后端，不收集数据，进度只存在浏览器里，可以导出和导入

## 运行

原生 HTML / CSS / JavaScript，没有依赖，不用构建。在本目录启动任意静态服务器：

```bash
python -m http.server 8000
```

然后打开 http://localhost:8000 。

## 部署

把整个目录放到任意静态托管即可，放在子目录（例如 `/campus-craft/`）也能运行。

GitHub Pages：仓库 Settings → Pages → Source 选 `Deploy from a branch`，分支选 `main`，目录选 `/ (root)`。

上线后改三处：

| 文件 | 内容 |
|---|---|
| `index.html` | `og:image` 换成完整网址，否则分享到微信等平台没有预览图 |
| `scene-config.js` 的 `SCENE_SHARE` | `url` 留空会自动用当前网址；想在分享图上放二维码，把图片放进 `assets/` 并填 `qr` |
| `game.js` 的 `ABOUT_EMAIL` | 想在“关于”里显示反馈邮箱就填上 |

## 文件

| 文件 | 内容 |
|---|---|
| `index.html` / `style.css` / `game.js` | 页面、样式、游戏逻辑 |
| `preset-recipes.js` | 作者定稿的 65 条配方和 5 条人生路线 |
| `more-recipes.js` | 其余 164 条配方：AI 生成、作者筛选，其中 31 条后来换过材料 |
| `scene-config.js` | 学长台词、主线目标、奖状、彩蛋、分享设置 |
| `icon-config.js` | 可用贴纸的名字 |
| `check.mjs` | 配方自检 |

加新配方：在 `more-recipes.js` 里照格式加一行，然后运行：

```bash
node check.mjs
```

它会检查配方有没有重复、图标是否存在、每个元素是否真能合出来、主线能否走完。

## 素材授权

| 素材 | 来源 | 授权 |
|---|---|---|
| 270 个元素贴纸、老猫学长、封面图 | 作者制作 | 版权归作者，未经许可不得使用 |
| 站酷快乐体、龙藏体、Noto Color Emoji | Google Fonts | SIL OFL 1.1 |
| 交互音效 | [Kenney](https://kenney.nl) | CC0 |
| 背景音乐 A cup of tea / Rainy Forest | TAD，OpenGameArt | CC0 |

第三方许可证原文在 `licenses/` 和 `assets/sound/`。

## 许可证

代码采用 MIT 许可证，可以自由参考和使用；`assets/icons/`、`assets/mascot/` 和封面图版权归作者所有，未经许可不得使用。详见 [LICENSE](LICENSE)。
