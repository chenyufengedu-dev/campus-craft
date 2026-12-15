<div align="center">

# 大学无限合成

把两个大学生活元素拖到一起，合成一个新梗。

早八 + 咖啡 = 续命，续命 + 图书馆 = 自习……合着合着，就合出了你的大学结局。

**[在线试玩](https://chenyufengedu-dev.github.io/campus-craft/)**

电脑和手机浏览器都能玩，不用下载，不用登录

<img src="assets/cover.png" alt="游戏主界面：课桌、抽屉和老猫学长" width="800">

</div>

## 玩法

从 8 张卡开始：早八、咖啡、DDL、食堂、室友、图书馆、外卖、手机。把两张卡叠在一起，可能会合出新东西；新卡还能继续往下合，越往后越离谱。

<p align="center"><img src="docs/combine.webp" alt="连续拖动卡片合成：续命、自习、期末周、战斗大师，最后合出高绩点" width="720"></p>

- **220 种元素**等你挖：考研自习室、电子榨菜、死鸭子嘴硬、床帘里的咸鱼……
- **5 条人生路线**：考研上岸、保研、考公上岸、拿到 Offer、延毕
- **7 个隐藏结局**和 **26 个藏得很深的梗**，要合到很深才碰得到
- **8 个学期的主线**，修满学分就能毕业
- 卡住了，可以问老猫学长要提示

## 合出你的大学结局

集齐一条路线，再亲手合出结局，会得到一份大学人格报告：上面有你的关键词、学长的评语，还有你在课桌上刻的字，可以存成图片分享。

<p align="center"><img src="docs/ending.webp" alt="合出延毕结局，弹出大学人格报告" width="720"></p>

## 手机也能玩

手机上点一张卡、再点一张卡就能合成。抽屉可以展开，搜索和筛选合过的卡。

<p align="center"><img src="docs/mobile.webp" alt="手机界面：合出拼单搭子；展开的抽屉" width="560"></p>

图鉴里能看到一共有多少种东西，没合出来的只显示问号。

<p align="center"><img src="docs/catalog.webp" alt="图鉴：已收集的元素和未发现的问号" width="720"></p>

## 怎么做出来的

- **配方**：65 条核心配方是作者手写的，包括 5 条人生路线；另外 164 条先由 AI 生成，再由作者逐条筛选，删掉不好笑、太牵强或不合适的。
- **美术**：270 个元素贴纸和老猫学长由作者制作，统一成同一种贴纸画风。
- **场景**：窗外的天色、课桌的光线和背景音乐会跟着现实时间变化，白天和深夜不一样。
- **没有后端**：纯静态网页，配方都在本地，进度保存在浏览器里，可以导出和导入，不收集任何数据。

## 本地运行

原生 HTML、CSS、JavaScript，没有依赖，不用构建。在仓库目录启动任意静态服务器：

```bash
python -m http.server 8000
```

然后打开 http://localhost:8000 。

## 部署

把整个目录放到任意静态托管就行，放在子目录（例如 `/campus-craft/`）也能运行。

用 GitHub Pages：仓库 Settings → Pages，Source 选 `Deploy from a branch`，分支选 `main`，目录选 `/ (root)`。

上线后可以改这几处：

| 文件 | 内容 |
|---|---|
| `index.html` | `og:image` 要用完整网址，换了网址记得同步改，分享到微信等平台才有预览图 |
| `scene-config.js` 的 `SCENE_SHARE` | `url` 留空会用当前网址；想在分享图上放二维码，把图片放进 `assets/` 并填 `qr` |
| `game.js` 的 `ABOUT_EMAIL` | 填上邮箱，“关于”里就会显示反馈入口 |

## 文件

| 文件 | 内容 |
|---|---|
| `index.html`、`style.css`、`game.js` | 页面、样式、游戏逻辑 |
| `preset-recipes.js` | 作者手写的 65 条配方和 5 条人生路线 |
| `more-recipes.js` | AI 生成、作者筛选的 164 条配方 |
| `scene-config.js` | 学长台词、主线目标、奖状、彩蛋、分享设置 |
| `icon-config.js` | 可用贴纸的名字 |
| `check.mjs` | 配方自检 |

加新配方：在 `more-recipes.js` 里照格式加一行，然后运行：

```bash
node check.mjs
```

它会检查配方有没有重复、图标是否存在、每个元素能不能合出来、主线能不能走完。

## 素材授权

| 素材 | 来源 | 授权 |
|---|---|---|
| 270 个元素贴纸、老猫学长、封面图和 `docs/` 里的截图 | 作者制作 | 版权归作者，未经许可不得使用 |
| 站酷快乐体、龙藏体、Noto Color Emoji | Google Fonts | SIL OFL 1.1 |
| 交互音效 | [Kenney](https://kenney.nl) | CC0 |
| 背景音乐 A cup of tea / Rainy Forest | TAD，OpenGameArt | CC0 |

第三方许可证原文在 `licenses/` 和 `assets/sound/`。

## 许可证

代码采用 MIT 许可证，可以自由参考和使用。`assets/icons/`、`assets/mascot/`、封面图和 `docs/` 里的截图版权归作者所有，未经许可不得使用。详见 [LICENSE](LICENSE)。
