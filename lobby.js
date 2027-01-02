'use strict';
const $=selector=>document.querySelector(selector);
const all=selector=>Array.from(document.querySelectorAll(selector));
const items=all('.game');
const catalog=$('#catalog');
const input=$('#q');
const likes=$('#likes');
const storage='play-a-while/hearts/v1';
const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·，。]/g,'');
const classicTerms=items.map(card=>normal([card.dataset.name,card.dataset.tags,card.dataset.clue,
  card.querySelector('.open').title,card.querySelector('.hint').textContent,card.dataset.group].join(' ')));
// 6.0 search
const additions = {
 "hzrun": ["杭州跑酷 苏堤 龙井 西溪 滑翔 金币", "左右滑换道，上滑跳过矮栏"],
 "g35": [
  "日常 切切彩照 切黄瓜 切青瓜 切土豆 切土豆丝 拆快递 拆纸箱 抹黄油 吐司 孔雀 摆盘 拼盘 指尖摆盘 翠羽开屏 青瓜花盏 金丝小窝",
  "点「日常」，切几片再摆盘"
 ],
 "g11": [
  "捧脸 下巴托 手套 托住 掌心贴贴 掌心贴贴 月牙小睡 抱爪撒娇 藏鼻偷看",
  "点毛线手套，托住下巴"
 ],
 "doudou": [
  "沙发 布兔 小兔 守球 盖毯 喝水 沙发好梦 豆豆把小兔送给你 膝头蹭蹭 沙发好梦 小窝晚安",
  "点沙发上的小兔"
 ],
 "g13": [
  "拍照 双人照 合影 浴帽 雏菊 蜜橘 柴柴和小鸭的合影 雏菊花冠 绒绒兔耳 蜜橘卷",
  "点相机，拖小鸭贴脸再拍照"
 ],
 "g40": [
  "写曲 合奏 纸船写曲 鲸跃月湾 纸船写曲 鲸跃月湾 白鹤归汀 双鲤抱月",
  "点纸船，弹两声"
 ],
 "g39": [
  "吊坠 琉璃花窗 彩窗 花窗 玻璃猫 小猫的琉璃花窗 琥珀向阳花 双鱼映波 琉璃蝶翼",
  "点吊坠，再挑三颗珠子"
 ],
 "g24": [
  "叶拓 拓印 叶画 秋画 叶环 小柴的叶拓画 秋色疏枝 丹枫留影 蝶舞叶环",
  "点小画片，划出一枝秋叶"
 ],
 "g51": [
  "九张地图 地图 换岛 云桥岛 桂林 漓江 九寨沟 富士山 马特洪峰 托斯卡纳 双瀑岛 花环岛 月亮湾 琉璃岛灯 月光水母 逐浪蓝鲸 绕岛金龙",
  "点季节，换座岛"
 ],
 "g07": [
  "雪灯 摆灯 点灯 灯阵 小狐狸衔灯来 暖灯游鲤 冰灯月鹤 双鲤抱月",
  "点右侧的小灯笼"
 ],
 "g37": [
  "机关 黄铜 齿轮 连杆 机械 月下机械戏匣 赤金跃轮 白玉羽轮 双轮合奏",
  "点小戏匣，装上机关再按三角"
 ],
 "g19": [
  "合画 灯笼 剪纸 雪灯 小柴合画灯 流光蝶灯 雪绒花灯 抱球月兔灯",
  "点合画，在雪上横着画一笔"
 ],
 "g25": [
  "织梦 星路 星座 梦瓶 星光瓶里的梦 流金锦鲤 月光水母 极光青鸟",
  "点开星光瓶，在夜空画一笔"
 ],
 "g44": [
  "装瓶 砂瓶 沙瓶 山海砂瓶 日照金山 月下鲸海 极光雪岭",
  "点砂瓶，在瓶里划出山脊"
 ],
 "g44-2": [
  "冰晶 音乐盒 冰雕 冰晶八音盒 月湾低吟 朝霞雪铃 极光圆舞",
  "点冰琴，划过冰花听旋律"
 ],
 "g41": [
  "编铃 编钟 串铃 风向 画风成铃 青波双鲤 晚樱双雀 星河月舟",
  "点编铃，横划一笔挂上风铃"
 ],
 "g08": [
  "鱼灯 灯路 龙灯 双鱼灯 鱼灯夜游 一尾流金 双鲤映月 游龙追珠",
  "把右下角的鱼灯拖进水里画圈"
 ]
};
// Find the specific new interaction without obscuring classic hints.
const toys={
 "hzrun": [
  "乘风 茶叶 吸金",
  "接住茶叶，吸来身边的金币",
  [
   [
    "乘风 滑翔",
    "收集 20 枚金币乘风飞行",
    "乘风"
   ]
  ]
 ],
 "g11": [
  "绒团小小柴 横着摸过额头，再揉揉落下的绒团 揉一揉 小毛球 梳子 梳毛 绒毛 毛毡 小小柴 绒团 揉毛 两只柴学样 轻点毯子上的前爪，看谁先眨眼 揉揉蓬松脸 从眉心慢慢往上梳，再揉两圈脸颊 掌心伸懒腰 横着梳过额头，再按住绒团往旁边揉 绒团小小柴 横着摸过额头，再揉揉落下的绒团 小毛球 梳子 梳毛 绒毛 毛毡 小小柴 绒团 揉毛 软乎乎的脸颊",
  "横着摸过额头，再揉揉落下的绒团",
  [
   [
    "软乎乎的脸颊",
    "按住一边脸，慢慢揉个来回",
    "软乎乎的脸颊"
   ],
   [
    "两只柴学样 轻点毯子上的前爪，看谁先眨眼",
    "轻点毯子上的前爪，看谁先眨眼",
    "两只柴学样"
   ],
   [
    "揉揉蓬松脸 从眉心慢慢往上梳，再揉两圈脸颊",
    "从眉心慢慢往上梳，再揉两圈脸颊",
    "揉揉蓬松脸"
   ],
   [
    "掌心伸懒腰 横着梳过额头，再按住绒团往旁边揉",
    "横着梳过额头，再按住绒团往旁边揉",
    "掌心伸懒腰"
   ],
   [
    "绒团小小柴 横着摸过额头，再揉揉落下的绒团",
    "横着摸过额头，再揉揉落下的绒团",
    "绒团小小柴"
   ]
  ]
 ],
 "g13": [
  "小鸭泡泡滑梯 从浴盆右边的泡泡划到小鸭 揉一揉 泡泡眼镜 泡泡链 小鸭 泡泡滑梯 泡泡恶作剧 从左下泡沫向上拖到柴柴鼻尖松手 泡沫小白柴 按住浴盆左下的泡沫再松手 小鸭泡泡泳圈 从右边泡泡划到小鸭，停一停 小鸭泡泡滑梯 从浴盆右边的泡泡划到小鸭 泡泡眼镜 泡泡链 小鸭 泡泡滑梯 水花追着跑",
  "从浴盆右边的泡泡划到小鸭",
  [
   [
    "水花追着跑",
    "打开花洒，从一边耳朵冲到另一边",
    "水花追着跑"
   ],
   [
    "泡泡恶作剧 从左下泡沫向上拖到柴柴鼻尖松手",
    "从左下泡沫向上拖到柴柴鼻尖松手",
    "泡泡恶作剧"
   ],
   [
    "泡沫小白柴 按住浴盆左下的泡沫再松手",
    "按住浴盆左下的泡沫再松手",
    "泡沫小白柴"
   ],
   [
    "小鸭泡泡泳圈 从右边泡泡划到小鸭，停一停",
    "从右边泡泡划到小鸭，停一停",
    "小鸭泡泡泳圈"
   ],
   [
    "小鸭泡泡滑梯 从浴盆右边的泡泡划到小鸭",
    "从浴盆右边的泡泡划到小鸭",
    "小鸭泡泡滑梯"
   ]
  ]
 ],
 "g35": [
  "裱花皂 削一刀，点左下裱花，按住挤花 揉一揉 裱花 花嘴 挤花 抹刀 皂花 皂卷小蜗牛 削一刀，点裱花，再点小蜗牛 卷奶皮 削一刀，点裱花，再点卷奶皮 一笔花枝 削一刀，点裱花，拖玫瑰上皂 裱花皂 削一刀，点左下裱花，按住挤花 裱花 花嘴 挤花 抹刀 皂花 慢切黄瓜",
  "削一刀，点左下裱花，按住挤花",
  [
   [
    "慢切黄瓜",
    "点日常，试着慢慢向下切",
    "慢切黄瓜"
   ],
   [
    "皂卷小蜗牛 削一刀，点裱花，再点小蜗牛",
    "削一刀，点裱花，再点小蜗牛",
    "皂卷小蜗牛"
   ],
   [
    "卷奶皮 削一刀，点裱花，再点卷奶皮",
    "削一刀，点裱花，再点卷奶皮",
    "卷奶皮"
   ],
   [
    "一笔花枝 削一刀，点裱花，拖玫瑰上皂",
    "削一刀，点裱花，拖玫瑰上皂",
    "一笔花枝"
   ],
   [
    "裱花皂 削一刀，点左下裱花，按住挤花",
    "削一刀，点左下裱花，按住挤花",
    "裱花皂"
   ]
  ]
 ],
 "g25": [
  "小柴抱被窝 点格子毯盖好，轻提毯面 揉一揉 提毯 掖被子 肉垫 蹬脚 抱被子 格子毯 牵月入梦 点格子毯，等鲸鱼出现后拖动月亮 棉花爪爪窝 按住绿圆垫，等一枚小爪印 月亮卷卷被 点格子毯盖好，拎起月亮布标 小柴抱被窝 点格子毯盖好，轻提毯面 提毯 掖被子 肉垫 蹬脚 抱被子 格子毯 软垫里的爪印",
  "点格子毯盖好，轻提毯面",
  [
   [
    "软垫里的爪印",
    "按住软垫，等它凹下去再慢推",
    "软垫里的爪印"
   ],
   [
    "牵月入梦 点格子毯，等鲸鱼出现后拖动月亮",
    "点格子毯，等鲸鱼出现后拖动月亮",
    "牵月入梦"
   ],
   [
    "棉花爪爪窝 按住绿圆垫，等一枚小爪印",
    "按住绿圆垫，等一枚小爪印",
    "棉花爪爪窝"
   ],
   [
    "月亮卷卷被 点格子毯盖好，拎起月亮布标",
    "点格子毯盖好，拎起月亮布标",
    "月亮卷卷被"
   ],
   [
    "小柴抱被窝 点格子毯盖好，轻提毯面",
    "点格子毯盖好，轻提毯面",
    "小柴抱被窝"
   ]
  ]
 ],
 "g44": [
  "锦鲤砂庭 点「砂鲸」右下的木耙，在砂上轻划 划几下 耙砂 沙耙 耙沙 抚平 禅庭 沙纹 沙子 锦鲤 木耙 砂纹 画圈 寄居蟹筑城 点右下耙砂，按住上扫再点贝壳 软刷拾贝 在「砂鲸」点木耙，按住再往上扫 引泉放莲灯 在「砂鲸」点右下木耙，划一笔停住 锦鲤砂庭 点「砂鲸」右下的木耙，在砂上轻划 耙砂 沙耙 耙沙 抚平 禅庭 沙纹 沙子 锦鲤 木耙 砂纹 画圈 捧一把流沙",
  "点「砂鲸」右下的木耙，在砂上轻划",
  [
   [
    "捧一把流沙",
    "选拨砂，从砂堆里慢慢往上托",
    "捧一把流沙"
   ],
   [
    "寄居蟹筑城 点右下耙砂，按住上扫再点贝壳",
    "点右下耙砂，按住上扫再点贝壳",
    "寄居蟹筑城"
   ],
   [
    "软刷拾贝 在「砂鲸」点木耙，按住再往上扫",
    "在「砂鲸」点木耙，按住再往上扫",
    "软刷拾贝"
   ],
   [
    "引泉放莲灯 在「砂鲸」点右下木耙，划一笔停住",
    "在「砂鲸」点右下木耙，划一笔停住",
    "引泉放莲灯"
   ],
   [
    "锦鲤砂庭 点「砂鲸」右下的木耙，在砂上轻划",
    "点「砂鲸」右下的木耙，在砂上轻划",
    "锦鲤砂庭"
   ]
  ]
 ],
 "g08": [
  "掌心鱼群 按住池心水面，等小鱼围住花 划几下 花瓣 莲花 露珠 喂鱼 鱼群 萤鱼夜游 牵左下萤鱼画道弯，停一停 指间清泉 在池心慢慢来回划一小段 双珠回莲 按住水面两秒松手，轻拖叶上露珠 掌心鱼群 按住池心水面，等小鱼围住花 花瓣 莲花 露珠 喂鱼 鱼群 拨开一汪清泉",
  "按住池心水面，等小鱼围住花",
  [
   [
    "拨开一汪清泉",
    "贴着水面，左右慢慢捋两下",
    "拨开一汪清泉"
   ],
   [
    "萤鱼夜游 牵左下萤鱼画道弯，停一停",
    "牵左下萤鱼画道弯，停一停",
    "萤鱼夜游"
   ],
   [
    "指间清泉 在池心慢慢来回划一小段",
    "在池心慢慢来回划一小段",
    "指间清泉"
   ],
   [
    "双珠回莲 按住水面两秒松手，轻拖叶上露珠",
    "按住水面两秒松手，轻拖叶上露珠",
    "双珠回莲"
   ],
   [
    "掌心鱼群 按住池心水面，等小鱼围住花",
    "按住池心水面，等小鱼围住花",
    "掌心鱼群"
   ]
  ]
 ],
 "g51": [
  "云朵蛙梦 把天上的云拖到草地或小溪上 划几下 下雨 雨云 浇花 小蛙 青蛙 荷叶 荷花 向日葵 云朵 泡泡蛙 牵月夜游 拖左上月亮到草地围炉，去溪上乘莲 一露藏岛 点左下露珠擦雾，按住把岛捧起来 狐灯小径 拖右下红灯铺路，停一停搭亭 云朵蛙梦 把天上的云拖到草地或小溪上 下雨 雨云 浇花 小蛙 青蛙 荷叶 荷花 向日葵 云朵 泡泡蛙 莲船过弯",
  "把天上的云拖到草地或小溪上",
  [
   [
    "莲船过弯",
    "拖月亮到溪上，等小动物上船",
    "莲船过弯"
   ],
   [
    "牵月夜游 拖左上月亮到草地围炉，去溪上乘莲",
    "拖左上月亮到草地围炉，去溪上乘莲",
    "牵月夜游"
   ],
   [
    "一露藏岛 点左下露珠擦雾，按住把岛捧起来",
    "点左下露珠擦雾，按住把岛捧起来",
    "一露藏岛"
   ],
   [
    "狐灯小径 拖右下红灯铺路，停一停搭亭",
    "拖右下红灯铺路，停一停搭亭",
    "狐灯小径"
   ],
   [
    "云朵蛙梦 把天上的云拖到草地或小溪上",
    "把天上的云拖到草地或小溪上",
    "云朵蛙梦"
   ]
  ]
 ],
 "g24": [
  "小柴接叶球 在叶堆上画个小圈，轻放给小柴 划几下 揉叶球 树叶球 抛球 叶球 落叶球 藏不住的小柴 点叶堆，等小柴探头，轻点它的脸 掌心叶花 按住一堆叶子，左右梳一梳再松手 和小柴拔河 叶堆画小圈，拖到前爪旁停一下 小柴接叶球 在叶堆上画个小圈，轻放给小柴 揉叶球 树叶球 抛球 叶球 落叶球 落叶翻个身",
  "在叶堆上画个小圈，轻放给小柴",
  [
   [
    "落叶翻个身",
    "贴着小柴脚前的落叶，慢慢扫",
    "落叶翻个身"
   ],
   [
    "藏不住的小柴 点叶堆，等小柴探头，轻点它的脸",
    "点叶堆，等小柴探头，轻点它的脸",
    "藏不住的小柴"
   ],
   [
    "掌心叶花 按住一堆叶子，左右梳一梳再松手",
    "按住一堆叶子，左右梳一梳再松手",
    "掌心叶花"
   ],
   [
    "和小柴拔河 叶堆画小圈，拖到前爪旁停一下",
    "叶堆画小圈，拖到前爪旁停一下",
    "和小柴拔河"
   ],
   [
    "小柴接叶球 在叶堆上画个小圈，轻放给小柴",
    "在叶堆上画个小圈，轻放给小柴",
    "小柴接叶球"
   ]
  ]
 ],
 "g40": [
  "游鱼雨帘 点右边「拨雨帘」，横拨一串雨珠 听一听 金鱼 青鱼 雨帘 水滴 合奏 调速 弹雨 旋律 一池蛙歌 点「蛙唱」，弹几颗水珠再停手 一叶听雨 点「听荷雨」，按住湖面接雨 掌心月弓 点「拨雨帘」，横划底部月弓 游鱼雨帘 点右边「拨雨帘」，横拨一串雨珠 金鱼 青鱼 雨帘 水滴 合奏 调速 弹雨 旋律 琴石跷跷板",
  "点右边「拨雨帘」，横拨一串雨珠",
  [
   [
    "琴石跷跷板",
    "按住一颗琴石，慢慢从左滑到右",
    "琴石跷跷板"
   ],
   [
    "一池蛙歌 点「蛙唱」，弹几颗水珠再停手",
    "点「蛙唱」，弹几颗水珠再停手",
    "一池蛙歌"
   ],
   [
    "一叶听雨 点「听荷雨」，按住湖面接雨",
    "点「听荷雨」，按住湖面接雨",
    "一叶听雨"
   ],
   [
    "掌心月弓 点「拨雨帘」，横划底部月弓",
    "点「拨雨帘」，横划底部月弓",
    "掌心月弓"
   ],
   [
    "游鱼雨帘 点右边「拨雨帘」，横拨一串雨珠",
    "点右边「拨雨帘」，横拨一串雨珠",
    "游鱼雨帘"
   ]
  ]
 ],
 "g41": [
  "风里牵蝶 按住铃下水滴，往下拉再左右划 听一听 蝴蝶 晶坠 双蝶 湖面 风铃 牵蝶 山谷纸鸢 从「回声」左上放双燕，右上放游龙 竹梅折扇 从「吹阵风」上划，左右摇扇 湖上琴 按住纸鹤旁的水面，左右拨弦 风里牵蝶 按住铃下水滴，往下拉再左右划 蝴蝶 晶坠 双蝶 湖面 风铃 牵蝶 铃舌轻轻撞",
  "按住铃下水滴，往下拉再左右划",
  [
   [
    "铃舌轻轻撞",
    "轻拨一枚铃的上沿，再拨下沿",
    "铃舌轻轻撞"
   ],
   [
    "山谷纸鸢 从「回声」左上放双燕，右上放游龙",
    "从「回声」左上放双燕，右上放游龙",
    "山谷纸鸢"
   ],
   [
    "竹梅折扇 从「吹阵风」上划，左右摇扇",
    "从「吹阵风」上划，左右摇扇",
    "竹梅折扇"
   ],
   [
    "湖上琴 按住纸鹤旁的水面，左右拨弦",
    "按住纸鹤旁的水面，左右拨弦",
    "湖上琴"
   ],
   [
    "风里牵蝶 按住铃下水滴，往下拉再左右划",
    "按住铃下水滴，往下拉再左右划",
    "风里牵蝶"
   ]
  ]
 ],
 "g44-2": [
  "鲸游冰窗 点「冰河」右下的冰镐，划开薄霜 听一听 划冰 凿冰 冰面 刮霜 切冰 碎冰 浮冰 冰刷 冰镐 霜花 小鲸 极光鲸歌 点右下凿冰，横划鲸背听鲸歌 剥冰生霜 在「冰河」点冰镐，按住厚冰 冰舟换帆 在「冰河」点右下冰镐，划一段停住 鲸游冰窗 点「冰河」右下的冰镐，划开薄霜 划冰 凿冰 冰面 刮霜 切冰 碎冰 浮冰 冰刷 冰镐 霜花 小鲸 捧一团细雪",
  "点「冰河」右下的冰镐，划开薄霜",
  [
   [
    "捧一团细雪",
    "选拨砂，托起一小团冰砂",
    "捧一团细雪"
   ],
   [
    "极光鲸歌 点右下凿冰，横划鲸背听鲸歌",
    "点右下凿冰，横划鲸背听鲸歌",
    "极光鲸歌"
   ],
   [
    "剥冰生霜 在「冰河」点冰镐，按住厚冰",
    "在「冰河」点冰镐，按住厚冰",
    "剥冰生霜"
   ],
   [
    "冰舟换帆 在「冰河」点右下冰镐，划一段停住",
    "在「冰河」点右下冰镐，划一段停住",
    "冰舟换帆"
   ],
   [
    "鲸游冰窗 点「冰河」右下的冰镐，划开薄霜",
    "点「冰河」右下的冰镐，划开薄霜",
    "鲸游冰窗"
   ]
  ]
 ],
 "g37": [
  "流苏珠链 点左下牵珠链，拖一颗再轻放 听一听 珠花 手串 磁力 花芯 牵珠链 琉璃万花筒 点万花筒，拖外圈的珠子入镜 琉璃蝶扣 点牵珠链，再点盘蝶扣，上下捻珠 流苏七弦琴 点牵珠链，点珠成环后下拉流苏 流苏珠链 点左下牵珠链，拖一颗再轻放 珠花 手串 磁力 花芯 牵珠链 贴着盘沿滚",
  "点左下牵珠链，拖一颗再轻放",
  [
   [
    "贴着盘沿滚",
    "把珠子推到盘边，沿着弧线走",
    "贴着盘沿滚"
   ],
   [
    "琉璃万花筒 点万花筒，拖外圈的珠子入镜",
    "点万花筒，拖外圈的珠子入镜",
    "琉璃万花筒"
   ],
   [
    "琉璃蝶扣 点牵珠链，再点盘蝶扣，上下捻珠",
    "点牵珠链，再点盘蝶扣，上下捻珠",
    "琉璃蝶扣"
   ],
   [
    "流苏七弦琴 点牵珠链，点珠成环后下拉流苏",
    "点牵珠链，点珠成环后下拉流苏",
    "流苏七弦琴"
   ],
   [
    "流苏珠链 点左下牵珠链，拖一颗再轻放",
    "点左下牵珠链，拖一颗再轻放",
    "流苏珠链"
   ]
  ]
 ],
 "doudou": [
  "豆豆拔河 在客厅里拉住绳圈，左右晃一晃 陪它玩 拔河 麻绳 绳结 牵绳 毯边躲猫猫 点贴贴，把膝上的毯边往斜上方掀 掌心蹭蹭 来回挠挠豆豆的脸颊，再停一停 掌心接绳 点绳圈，再按住旁边的地毯 豆豆拔河 在客厅里拉住绳圈，左右晃一晃 拔河 麻绳 绳结 牵绳 爪子搭上来",
  "在客厅里拉住绳圈，左右晃一晃",
  [
   [
    "爪子搭上来",
    "点握手，托着豆豆的爪子轻摇",
    "爪子搭上来"
   ],
   [
    "毯边躲猫猫 点贴贴，把膝上的毯边往斜上方掀",
    "点贴贴，把膝上的毯边往斜上方掀",
    "毯边躲猫猫"
   ],
   [
    "掌心蹭蹭 来回挠挠豆豆的脸颊，再停一停",
    "来回挠挠豆豆的脸颊，再停一停",
    "掌心蹭蹭"
   ],
   [
    "掌心接绳 点绳圈，再按住旁边的地毯",
    "点绳圈，再按住旁边的地毯",
    "掌心接绳"
   ],
   [
    "豆豆拔河 在客厅里拉住绳圈，左右晃一晃",
    "在客厅里拉住绳圈，左右晃一晃",
    "豆豆拔河"
   ]
  ]
 ],
 "g19": [
  "小柴蹦蹦鼓 点脚边的小鼓，按住再松手 陪它玩 弹鼓 颠球 花式 接力 折返球 蹦蹦鼓 小鼓 大鼓 小熊猫藏球 点探头的小熊猫，再轻点滚球 揉揉兔球 点左下「揉揉」，按住兔球 掌心颠球 点爪印，按住雪地等球落进手套 小柴蹦蹦鼓 点脚边的小鼓，按住再松手 弹鼓 颠球 花式 接力 折返球 蹦蹦鼓 小鼓 大鼓 把球递给你",
  "点脚边的小鼓，按住再松手",
  [
   [
    "把球递给你",
    "点小熊猫，带着球慢慢递过去",
    "把球递给你"
   ],
   [
    "小熊猫藏球 点探头的小熊猫，再轻点滚球",
    "点探头的小熊猫，再轻点滚球",
    "小熊猫藏球"
   ],
   [
    "揉揉兔球 点左下「揉揉」，按住兔球",
    "点左下「揉揉」，按住兔球",
    "揉揉兔球"
   ],
   [
    "掌心颠球 点爪印，按住雪地等球落进手套",
    "点爪印，按住雪地等球落进手套",
    "掌心颠球"
   ],
   [
    "小柴蹦蹦鼓 点脚边的小鼓，按住再松手",
    "点脚边的小鼓，按住再松手",
    "小柴蹦蹦鼓"
   ]
  ]
 ],
 "g39": [
  "双爪弹珠 点盘外的猫爪珠，斜划碰彩珠 陪它玩 对拨 玻璃猫爪 弹珠 对打 回球 小猫藏珠 点盘外招财猫，再点猫爪猜珠 小猫托珠串 点盘外的红绳，按住星珠来回推拉 弹弦换珠 点盘外猫爪珠，按住盘底下拉松手 双爪弹珠 点盘外的猫爪珠，斜划碰彩珠 对拨 玻璃猫爪 弹珠 对打 回球 小猫回旋球",
  "点盘外的猫爪珠，斜划碰彩珠",
  [
   [
    "小猫回旋球",
    "把红珠推向小猫，再试着勾回来",
    "小猫回旋球"
   ],
   [
    "小猫藏珠 点盘外招财猫，再点猫爪猜珠",
    "点盘外招财猫，再点猫爪猜珠",
    "小猫藏珠"
   ],
   [
    "小猫托珠串 点盘外的红绳，按住星珠来回推拉",
    "点盘外的红绳，按住星珠来回推拉",
    "小猫托珠串"
   ],
   [
    "弹弦换珠 点盘外猫爪珠，按住盘底下拉松手",
    "点盘外猫爪珠，按住盘底下拉松手",
    "弹弦换珠"
   ],
   [
    "双爪弹珠 点盘外的猫爪珠，斜划碰彩珠",
    "点盘外的猫爪珠，斜划碰彩珠",
    "双爪弹珠"
   ]
  ]
 ],
 "g07": [
  "狐狸的雪窝 点桌边红手套，在雪地里推一推 陪它玩 压雪 推雪 雪道 狐狸 雪地 足迹 雪夜相逢 点「邀白兔」，再点两处雪地 狐狸的雪枕 点红手套，按住雪地一会儿再松手 雪兔来敲门 点红手套，在雪地横着来回搓 狐狸的雪窝 点桌边红手套，在雪地里推一推 压雪 推雪 雪道 狐狸 雪地 足迹 雪地里滚一圈",
  "点桌边红手套，在雪地里推一推",
  [
   [
    "雪地里滚一圈",
    "贴着球内下沿，向右慢慢推",
    "雪地里滚一圈"
   ],
   [
    "雪夜相逢 点「邀白兔」，再点两处雪地",
    "点「邀白兔」，再点两处雪地",
    "雪夜相逢"
   ],
   [
    "狐狸的雪枕 点红手套，按住雪地一会儿再松手",
    "点红手套，按住雪地一会儿再松手",
    "狐狸的雪枕"
   ],
   [
    "雪兔来敲门 点红手套，在雪地横着来回搓",
    "点红手套，在雪地横着来回搓",
    "雪兔来敲门"
   ],
   [
    "狐狸的雪窝 点桌边红手套，在雪地里推一推",
    "点桌边红手套，在雪地里推一推",
    "狐狸的雪窝"
   ]
  ]
 ]
};
const terms=classicTerms.map((old,i)=>{
 const id=items[i].id;
 return old+normal(additions[id][0]+toys[id][0]+(id==='g44'?additions['g44-2'][0]+toys['g44-2'][0]:''));
});
const isIce=tokens=>tokens.some(t=>t.length>1&&normal(additions['g44-2'][0]+toys['g44-2'][0]).includes(t)&&!normal(additions.g44[0]+toys.g44[0]).includes(t));
function resultHint(game,tokens,snow){
 const key=game.id==='g44'&&snow?'g44-2':game.id;
 const [keywords,intro]=additions[key];
 // Typing a name from the playbook should always show that exact first move.
 const match=toys[key][2].find(([, ,name])=>normal(name)===tokens.join(''));
 if(match)return match[1];
 for(const [text,hint] of toys[key][2]){
  if(tokens.some(t=>t.length>1&&normal(text).includes(t)&&!normal(keywords).includes(t)))return hint;
 }
 if(tokens.some(t=>t.length>1&&normal(toys[key][0]).includes(t)&&!normal(keywords).includes(t)))return toys[key][1];
 if(intro&&tokens.some(t=>t.length>1&&normal(keywords).includes(t)))return intro;
 return game.id==='g44'?sandLabel(snow):returnHints.get(key)||originalHints.get(key);
}
// end search
const sandModes = all('#chooser-g44 .version');
const sandHint = $('#hint-g44').textContent;
const originalHints = new Map(items.map(card => [card.id, card.querySelector('.hint').textContent]));
const returnHints = new Map();
// A precise search can open a worktop directly. Browsing still opens the soap.
const soapLink = $('#g35 .open');
const soapTitle = soapLink.title;
const worktops = [
 [/^(切)?[黄青]瓜$/, '#cucumber', '切黄瓜，慢慢往下走刀'],
 [/^(切)?土豆(丝)?$/, '#potato', '切土豆丝，轻点落刀'],
 [/^(抹)?黄油$|^吐司$/, '#butter', '刮一卷黄油，抹在吐司上'],
 [/^(拆)?(快递|纸箱)$/, '#parcel', '顺着胶带划开纸箱']
];
function worktopFor(tokens){
 const topic=tokens.join('').replace(/^(切切彩[皂照]|日常)/,'');
 return worktops.find(([pattern])=>pattern.test(topic));
}
function sandLabel(snow) {
  return returnHints.get(snow ? 'g44-2' : 'g44') || (snow ? '划开冰河，引鲸换气' : sandHint);
}
let group='', saved=new Set(), saveFailed=false, timer;
function remember(){
 try{saved=new Set(JSON.parse(localStorage.getItem(storage)||'[]'))}catch{saveFailed=true}
}
remember();
function note(text){
 $('#note').textContent=text;$('#note').hidden=false;
 clearTimeout(timer); timer=setTimeout(()=>$('#note').hidden=true,2300);
}
function show(store=true){
 const fav=group==='favorites';
 likes.setAttribute('aria-pressed',String(fav));
 const tokens=input.value.trim().split(/\s+/).map(normal).filter(Boolean);
 const worktop=worktopFor(tokens);
 const tail=worktop ? worktop[1] : '';
 if(soapLink.hash!==tail)soapLink.hash=tail;
 soapLink.title=worktop ? worktop[2] : soapTitle;
 const snow=tokens.some(t=>/冰|听雪|雪花|雪景/.test(t))||isIce(tokens);
 $('#g44 .open').href=sandModes[snow?1:0].href;
 $('#hint-g44').textContent=sandLabel(snow);
 const filtering=!!group||tokens.length>0;
 let count=0;
 items.forEach((game,i)=>{
  const liked=saved.has(game.id), visible=(!group||(fav?liked:game.dataset.group===group))&&tokens.every(t=>terms[i].includes(t));
  // 6.0 search
  game.querySelector('.hint').textContent=game.id==='g35' && worktop ? worktop[2] : resultHint(game,tokens,snow);
  // end search
  game.hidden=!visible;
  if(visible)count++;
  const btn=game.querySelector('.save');
  btn.setAttribute('aria-pressed',String(liked));
  btn.setAttribute('aria-label',(liked?'取消收藏':'收藏')+game.dataset.name);
 });
 catalog.hidden=!count;
 $('#total').hidden=filtering;
 $('footer').hidden=!count;
 $('#premiere').hidden=filtering;
 $('#celebration').hidden=!!input.value.trim()||fav;
 all('.cat').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.key===group)));
 $('#clear').hidden=!input.value;
 $('#empty').hidden=count>0;
 $('#results').hidden=!count||!filtering;
 $('#results span').textContent=(fav?'我的收藏':group||'搜索结果')+' · '+count+' 款';
 const noFav=fav&&!items.some(game=>saved.has(game.id));
 $('#empty h2').textContent=noFav?'还没有收藏游戏':'没有找到匹配的游戏';
 $('#empty p').textContent=noFav?'点游戏旁的爱心，就能收藏到这台设备。':'换个关键词，或切换到全部游戏试试。';
 $('#random').disabled=!count;
 if(store)try{
  const url=new URL(location.href);
  url.searchParams.delete('view');
  history.replaceState({...history.state,group,q:input.value},'',url);
 }catch{}
}
function filter(key){group=key;input.value='';show()}
function restore(){
 const state=history.state||{};
 group=state.group==='favorites'||all('.cat').some(c=>c.dataset.key===state.group)?state.group:'';
 input.value=typeof state.q==='string'?state.q:'';
 show(new URL(location.href).searchParams.get('view')==='latest')
}
function modal(el){
 if(el.showModal)el.showModal();else el.setAttribute('open','');
}
function closeBox(el){if(el.close)el.close();else el.removeAttribute('open')}
all('.close').forEach(el=>el.onclick=()=>closeBox(el.closest('dialog')));
all('dialog').forEach(el=>el.onclick=ev=>{if(ev.target!==el)return;const b=el.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)closeBox(el)});
all('.variant').forEach(btn=>btn.onclick=()=>modal(document.getElementById(btn.getAttribute('aria-controls')||'chooser')));
all('.version').forEach(el=>el.onclick=()=>closeBox(el.closest('dialog')));
all('.cat').forEach(el=>el.onclick=()=>filter(el.dataset.key));
likes.onclick=()=>filter(group==='favorites'?'':'favorites');
input.oninput=()=>show();
input.addEventListener('keydown',ev=>{
 if(ev.key==='Enter' && !ev.isComposing)input.blur();
});
$('#clear').onclick=()=>{input.value='';input.focus();show()};
$('#reset').onclick=$('#restore').onclick=e=>{
 filter('');
 if(e.detail===0) $('.cat[data-key=""]').focus();
};
$('#catalog').addEventListener('click',e=>{
 const btn=e.target.closest('.save');if(!btn)return;
 const card=btn.closest('.game'),id=card.id, was=saved.has(id);
 if(was)saved.delete(id);else saved.add(id);
 try{localStorage.setItem(storage,JSON.stringify([...saved]));saveFailed=false}catch{saveFailed=true}
 show();
 if(saveFailed) note('浏览器未允许保存，本次更改仅在当前页面有效');
 else note(was?'已取消收藏':'已收藏到此浏览器');
 if(card.hidden && e.detail===0) {
  const next = items.find(item=>!item.hidden);
  (next ? next.querySelector('.save') : $('#restore')).focus();
 }
});
$('#random').onclick=()=>{
 const pool=items.filter(i=>!i.hidden);if(pool.length)pool[Math.floor(Math.random()*pool.length)].querySelector('.open').click();
}
// File previews open each entry explicitly and never share a private file path.
const localPreview = location.protocol === 'file:';
if(localPreview){
 $('.brand').href = 'index.html';
 all('.open, .version').forEach(link=>link.href = new URL('index.html',link.href).href);
}
const homepage = localPreview ? 'https://raochaosq-lang.github.io/play-a-while/' : new URL('./',location.href).href;
$('#url').value=homepage;
$('#url').onclick=e=>e.target.select();
$('#copy').onclick=async()=>{
 try{
  if(!navigator.clipboard)throw Error();
  await navigator.clipboard.writeText(homepage);closeBox($('#sharebox'));note('链接已复制');
 }catch{$('#url').focus();$('#url').select();$('#sharebox p').textContent='链接已选中，请长按或使用复制快捷键。'}
}
$('#share').onclick=async()=>{
 if(localPreview)$('#sharebox p').textContent='这里分享的是线上游戏厅，与你正在看的本地预览可能不同。';
 if(!localPreview&&navigator.share)try{await navigator.share({title:document.title,url:homepage});return}catch(e){if(e.name==='AbortError')return}
 if(!localPreview&&/MicroMessenger/i.test(navigator.userAgent))$('#sharebox p').textContent='点微信右上角的「···」发送给朋友，或复制链接。';
 modal($('#sharebox'));
}
$('#up').onclick=()=>window.scrollTo(0,0);
addEventListener('scroll',()=>$('#up').hidden=scrollY<600,{passive:true});
addEventListener('storage',ev=>{if(ev.key===storage){remember();show(false)}});
addEventListener('pageshow',()=>{if(!saveFailed)remember();restore()});
restore();

// The canvas is idle until the visitor lights a firework.
;(() => {
  const banner = document.getElementById('celebration');
  const button = document.getElementById('spark');
  const canvas = document.getElementById('sky');
  if (!banner || !button || !canvas) return;
  const lettering = banner.querySelector('.lettering');
  const useText = () => lettering.replaceWith(lettering.alt);
  lettering.addEventListener('error', useText, { once: true });
  if (lettering.complete && !lettering.naturalWidth) useText();

  const landscape = banner.querySelector('.landscape');
  const night = landscape.querySelector('img');
  const showNight = () => { night.hidden = !night.naturalWidth };
  night.addEventListener('error', showNight);
  night.addEventListener('load', showNight);
  if (night.complete) showNight();
  const compact = matchMedia(landscape.querySelector('source').media);
  let ctx;
  try { ctx = canvas.getContext('2d'); } catch {}
  button.hidden = !ctx;
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#ff92aa', '#95e7ff', '#ffcf76', '#ffac91'];
  const bursts = [];
  let frame = 0, timeout = 0, index = 0, last = -Infinity;
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const spread = t => 1 - Math.exp(-5 * t);

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    frame = 0;
    bursts.length = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function draw({ x, y, radius, color, sparks, sticker }, age) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    glow.addColorStop(0, '#fff1cf');
    glow.addColorStop(.16, color + 'a0');
    glow.addColorStop(1, color + '00');
    ctx.globalAlpha = .95 * (1 - age) ** 3;
    ctx.fillStyle = glow;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    // Drag slows the expansion while gravity bends each fading tail.
    const fall = radius * 1.06;
    const tail = Math.max(0, age - .24);
    const mid = (tail + age) / 2;
    const start = spread(tail), half = spread(mid), end = spread(age);
    const intensity = clamp(radius / 54, .72, 1);
    for (const p of sparks) {
      const fade = clamp((p.life - age) * 2.1, 0, 1);
      if (!fade) continue;
      const size = p.size * intensity;
      const px = p.x * end, py = p.y * end + fall * age * age;
      ctx.beginPath();
      ctx.moveTo(p.x * start, p.y * start + fall * tail * tail);
      ctx.quadraticCurveTo(p.x * half, p.y * half + fall * tail * mid, px, py);
      ctx.strokeStyle = color;
      ctx.globalAlpha = fade * .21;
      ctx.lineWidth = size * 3.6;
      ctx.stroke();
      ctx.globalAlpha = fade * .84;
      ctx.lineWidth = size * .7;
      ctx.stroke();
      ctx.globalAlpha = fade * (.76 + .24 * Math.sin(p.phase + age * 34));
      ctx.fillStyle = '#fff2d0';
      ctx.beginPath();
      ctx.arc(px, py, size, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = fade * .67;
      for (let i = 1; i <= 5; i++) {
        const t = age - i * p.delay;
        if (t <= 0) break;
        const scale = spread(t);
        ctx.fillRect(p.x * scale + Math.sin(p.phase * i) * 1.7,
          p.y * scale + fall * (t * t + .24 * (age - t)), size, size);
      }
    }
    if (sticker?.naturalWidth) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = clamp((1 - age) * 3, 0, 1);
      const side = radius * (.85 + Math.sin(age * Math.PI) * .28) * spread(age * 2);
      ctx.translate(0, radius * (age * age - .1));
      ctx.rotate(-.28 + age * .5);
      ctx.drawImage(sticker, -side/2, -side/2, side, side);
    }
    ctx.restore();
  }

  function paint(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    while (bursts.length && now - bursts[0].born >= 1500) bursts.shift();
    for (const burst of bursts) draw(burst, (now - burst.born) / 1500);
    frame = bursts.length ? requestAnimationFrame(paint) : 0;
  }

  banner.addEventListener('click', event => {
    const now = performance.now();
    if (now - last < 130 || document.hidden) return;
    const { width: w, height: h, left, top } = canvas.getBoundingClientRect();
    if (!w || !h) return;
    last = now;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (!bursts.length) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.scale(ratio, ratio);
    }
    // Each composition leaves a different patch of sky between the greeting and the faces.
    const art = landscape.getBoundingClientRect();
    const start = Math.max(...Array.from(banner.querySelector('.greeting').children,
      el => el.getBoundingClientRect().right)) - left + 4;
    const end = w - (compact.matches ? .4 * art.width : .47 * Math.max(art.width, h * 3));
    const radius = Math.max(8, Math.min(h * .38, (end - start) / 2.12));
    const minX = start + radius;
    const maxX = Math.max(minX, end - radius);
    const [u, v] = [[.08, .39], [.57, .51], [.29, .32], [.86, .42]][index % 4];
    const auto = button.contains(event.target) || !event.detail;
    const x = auto ? minX + u * (maxX - minX) : clamp(event.clientX - left, minX, maxX);
    // On phones the painted gold burst already fills the upper sky.
    const y = auto ? h * (compact.matches ? v + .18 : v) : clamp(event.clientY - top, .25 * h, .62 * h);
    const count = radius > 60 ? 60 : 40;
    const pins = all('.pin img').filter(img => img.naturalWidth);
    const sticker = pins.length ? pins[index % pins.length] : null;
    const heart = index % 3 === 2;
    const sparks = Array.from({ length: count }, (_, i) => {
      const angle = (i + Math.random() * .6) * 2 * Math.PI / count;
      const r = radius * (i % 3 ? .82 + Math.random() * .22 : .45 + Math.random() * .26);
      const cx = Math.cos(angle), sy = Math.sin(angle);
      const px = heart ? radius * sy ** 3 : r * cx;
      const py = heart ? radius * (-13*cx + 5*Math.cos(2*angle) + 2*Math.cos(3*angle)
        + Math.cos(4*angle) - 4) / 16 : r * sy - radius * .09;
      return { x: px, y: py, phase: angle * 9,
        size: .65 + Math.random() * .84, life: .55 + Math.random() * .45, delay: .06 + Math.random() * .07 };
    });
    const burst = { x, y, radius, color: heart ? colors[0] : colors[index % colors.length], sparks, sticker, born: now - 30 };
    index++;
    if (reduced.matches) {
      stop();
      draw(burst, .29);
      timeout = setTimeout(stop, 1300);
      return;
    }
    if (bursts.length === 3) bursts.shift();
    bursts.push(burst);
    if (!frame) paint(now);
  });

  addEventListener('pagehide', stop);
  addEventListener('resize', stop);
  document.addEventListener('visibilitychange', stop);
  reduced.addEventListener?.('change', stop);
})();

// Restore the latest discovery even when Safari resumes a cached lobby.
(() => {
 const scene = JSON.parse($('#stories').textContent);
 const {moments,scope,nextMove} = window.arcadeMoments;
 function updateShelf() {
   const newest = [];
   returnHints.clear();
   for (const id of Object.keys(scene)) {
     const entries = moments(id);
     if (!entries.length) continue;
     newest.push(entries[0]);
     returnHints.set(id,nextMove(id,entries));
   }
   newest.sort((a,b) => b.last-a.last);
   show(false);
   const recent = newest[0];
   const feature = recent?.key || 'g11';
   const {name,variants,url} = scene[feature];
   const next = returnHints.get(feature);
   $('#lead').textContent = recent ? variants[recent.variant] + ' · 我的瞬间' : '小柴会跟你眨眼吗？';
   $('#subline').textContent = next || '点点两边脸，等它回应';
   $('#featured').href = recent ? 'moments/#mine' : url;
   $('#featured').setAttribute('aria-label', recent ? '查看我的瞬间，' + name + variants[recent.variant] : '试试摸摸柴犬');
   $('#revisit').hidden = false;
   $('#revisit').textContent = recent ? '再玩一次' : '去试试';
   $('#revisit').href = url;
   $('#revisit').setAttribute('aria-label',(recent ? '再玩一次' : '去试试') + name + (next ? '，' + next : ''));
   const ids = [...new Set([feature,...newest.map(m=>m.key),'g44','g51','g11'])].slice(0,3).reverse();
   $('#strips').replaceChildren(...ids.map(id=>{
     const img = new Image();
     const cover = document.getElementById(id)?.querySelector('.art img');
     img.src = !recent && cover ? cover.src : 'moments/' + scene[id].thumb;
     img.loading = 'lazy';
     img.alt = '';
     return img;
   }));
 }
 updateShelf();
 addEventListener('pageshow',e=>{ if (e.persisted) updateShelf(); });
 addEventListener('arcade:return',updateShelf);
 addEventListener('storage',e=>{ if (!e.key || e.key.startsWith(scope)) updateShelf(); });
})();

/* The pocket projector stores only finished, game-rendered artwork. One latest
   frame per scene, and up to twelve hand-picked prints. No network requests. */
const Pocket = (() => {
  'use strict';
  const name = 'play-a-while-cinema-v6', table = 'frames', preference = 'play-a-while/cinema/pause';
  const ids = 'doudou g35 g40 g07 g08 g39 g37 g41 g44 g44-2 g51 g11 g13 g19 g24 g25'.split(' ');
  const enabled = () => { try { return localStorage.getItem(preference) !== '1' } catch {return false} };
  function setEnabled(on) {
    try {
      if (on) localStorage.removeItem(preference);
      else localStorage.setItem(preference,'1');
      return enabled() === on;
    } catch {return false}
  }
  function use(mode, task) {
    return new Promise((resolve,reject) => {
      let cancelled = false;
      const open = indexedDB.open(name,1);
      open.onupgradeneeded = () => open.result.createObjectStore(table,{keyPath:'id'});
      open.onblocked = open.onerror = () => {cancelled=true; reject(new Error('暂时不能读取本机相册'))};
      open.onsuccess = () => {
        const db=open.result;
        if (cancelled) {db.close();return}
        db.onversionchange = () => db.close();
        try {
          const tx=db.transaction(table,mode);
          let result;
          tx.oncomplete=()=>resolve(result);
          tx.onabort=tx.onerror=()=>reject(tx.error || new Error('本机相册空间不足'));
          task(tx.objectStore(table),value=>{result=value});
        } catch(err) {reject(err)}
        finally {db.close()}
      };
    });
  }
  function valid(r) {
    return r && ids.includes(r.game) && [0,1,2].includes(r.variant) &&
      Number.isSafeInteger(r.time) && r.time > 0 && r.blob instanceof Blob && r.blob.size > 0 &&
      r.blob.size < 3500000 && /^(image\/jpeg|image\/png|image\/webp)$/.test(r.blob.type) &&
      (r.id===r.game+'-'+r.variant || r.id==='print-'+r.game+'-'+r.time);
  }
  // Some WebKit profiles support IndexedDB but refuse Blob/File writes.
  // Encode before creating the transaction so it can't auto-close during I/O.
  async function pack({blob,game,variant,id,time}) {
    const bytes=await blob.arrayBuffer();
    return {game,variant,id,time,bytes,mime:blob.type};
  }
  function unpack(row) {
    if(row?.blob instanceof Blob)return row;
    if(!(row?.bytes instanceof ArrayBuffer)||row.bytes.byteLength>=3500000)return null;
    const {bytes,mime,...entry}=row;
    return {...entry,blob:new Blob([bytes],{type:mime})};
  }
  const all = () => use('readonly',(s,end)=>{
    s.getAll().onsuccess=e=>end(e.target.result.map(unpack).filter(valid).sort((a,b)=>b.time-a.time));
  });
  async function save(entry) {
    if (!valid(entry)) return Promise.reject(new Error('图片没有准备好'));
    const packed=await pack(entry);
    return use('readwrite',(s,end)=>{
      s.get(entry.id).onsuccess=e=>{
        if ((e.target.result?.time || 0)>entry.time || !enabled()) return end(false);
        s.put(packed);end(true);
      };
    });
  }
  async function pin(entry) {
    const id='print-'+entry.game+'-'+entry.time;
    if (!valid(entry)) return Promise.reject(new Error('无法收藏这张画面'));
    const packed=await pack(entry);
    return use('readwrite',(s,end)=>{
      s.getAllKeys().onsuccess=e=>{
        const keys=e.target.result;
        if (keys.includes(id)) return end(id);
        if (keys.filter(k=>String(k).startsWith('print-')).length>=12) return end(false);
        s.put({...packed,id}); end(id);
      };
    });
  }
  // Never remove a newer picture saved by another tab.
  function remove(entries) {
    return use('readwrite',(s,end)=>{
      for (const entry of entries) {
        s.get(entry.id).onsuccess=e=>{if(e.target.result?.time===entry.time)s.delete(entry.id)};
      }
      end(true);
    });
  }
  return {all,save,pin,remove,enabled,setEnabled};
})();
// Only consult the local projector once a picture has actually been saved.
(() => {
  const door = document.querySelector('#projector');
  const label = door.querySelector('span');
  let url,request=0;
  async function refresh() {
    const current=++request;
    try {
      if (!localStorage.getItem('play-a-while/cinema/latest')) return;
      const rows = await Pocket.all();
      if (request!==current) return;
      const row=rows[0];
      const pic=door.querySelector('img');
      pic?.remove();
      door.querySelector('svg').style.display=row?'none':'';
      if (url) URL.revokeObjectURL(url);
      label.textContent=row?'看我的作品':'看作品和玩法';
      if (!row) return;
      const image=new Image();
      image.alt='';
      image.src=url=URL.createObjectURL(row.blob);
      door.prepend(image);
    } catch {}
  }
  refresh();
  addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  addEventListener('storage',e=>{if(!e.key||e.key==='play-a-while/cinema/latest')refresh()});
})();
