/**
 * 圣诞树人格测试 · 完整内容配置 (试测版 1.0)
 * 来源：Obsidian《Ai vibecoding/圣诞人格测试》全部笔记
 */
(function (globalScope) {
  'use strict';

  // 四个题段（对应 PRD 题段线索 + 极简冬夜时间戳小巧思）
  const ACTS = [
    {
      id: 'act1',
      range: [1, 3],
      label: '傍晚 · 来信与热饮',
      time: '18:15',
      motif: 'envelope',
      hint: '夜色刚落，集市的灯一盏盏亮起来'
    },
    {
      id: 'act2',
      range: [4, 6],
      label: '入夜 · 车票与地图',
      time: '20:30',
      motif: 'map',
      hint: '决定今晚要去哪里，和谁并肩'
    },
    {
      id: 'act3',
      range: [7, 9],
      label: '深冬 · 派对与手作',
      time: '22:10',
      motif: 'star',
      hint: '屋里很暖，枝头慢慢挂满微光'
    },
    {
      id: 'act4',
      range: [10, 12],
      label: '零点 · 歌声与毛毯',
      time: '23:45',
      motif: 'vinyl',
      hint: '靠近假期的最后三小时，回归最真实的节奏'
    }
  ];

  // 12 道情境题 + 48 条真实选项短语（用于 R2 个性化回响）
  const QUESTIONS = [
    {
      id: 'Q01',
      index: 1,
      dim: 'S',
      act: 'act1',
      time: '17:50',
      shortTitle: '几人份的圣诞夜',
      prompt: '群里有人问「今年圣诞夜，几个人刚刚好？」你心里的答案是？',
      options: [
        { letter: 'A', text: '朋友的朋友也来，热热闹闹挤满一屋。', phrase: '期待热热闹闹挤满一屋的圣诞夜' },
        { letter: 'B', text: '平时一起玩的那一桌人。', phrase: '偏爱平时一起玩的那一桌人围坐过节' },
        { letter: 'C', text: '两个人，能把最近的事慢慢聊完。', phrase: '更想两个人把最近的事慢慢聊完' },
        { letter: 'D', text: '一人份，给我留个靠窗的位子就好。', phrase: '留给自己一个靠窗的一人份位子' }
      ]
    },
    {
      id: 'Q02',
      index: 2,
      dim: 'E',
      act: 'act1',
      time: '18:20',
      shortTitle: '冬天的第一杯',
      prompt: '圣诞集市上，四杯热饮同价。轮到你点单了，选哪杯？',
      options: [
        { letter: 'A', text: '店主的神秘特调，喝了再猜是什么。', phrase: '点了店主的神秘特调，喝了再猜里面是什么' },
        { letter: 'B', text: '没喝过的烤梨乌龙，茶底是我喜欢的。', phrase: '挑了没喝过的烤梨乌龙，在喜欢的茶底上尝鲜' },
        { letter: 'C', text: '常点的热巧克力，今天加一小撮海盐。', phrase: '在常点的热巧克力里只多加了一小撮海盐' },
        { letter: 'D', text: '老样子，连糖度都照旧。', phrase: '点了老样子，连糖度都照旧' }
      ]
    },
    {
      id: 'Q03',
      index: 3,
      dim: 'O',
      act: 'act1',
      time: '18:55',
      shortTitle: '礼物倒计时',
      prompt: '离交换礼物还有两周。按你平时的习惯，接下来会怎么做？',
      options: [
        { letter: 'A', text: '今天就定好礼物、包装和下单时间。', phrase: '提前两周就定好礼物、包装和下单时间' },
        { letter: 'B', text: '先列两三个备选，周末再定。', phrase: '先列好两三个礼物备选，留到周末敲定' },
        { letter: 'C', text: '心里有个大方向，逛到合适的就买。', phrase: '心里有个大概方向，逛到合适的再顺手买下' },
        { letter: 'D', text: '找天去小店随便逛，看到什么心动就选什么。', phrase: '挑一天去小店随便逛，遇到心动的再决定' }
      ]
    },
    {
      id: 'Q04',
      index: 4,
      dim: 'S',
      act: 'act2',
      time: '19:40',
      shortTitle: '午饭后的续摊',
      prompt: '周六和朋友吃完午饭，下午谁都没事。哪种节奏让你最舒服？',
      options: [
        { letter: 'A', text: '午饭就刚好，剩下的时间留给自己。', phrase: '吃完午饭就刚好，把剩下的下午留给自己' },
        { letter: 'B', text: '一起散一小段步，再各自去逛。', phrase: '和朋友散一小段步，再各自去逛' },
        { letter: 'C', text: '再一起逛到傍晚，晚饭各自回家吃。', phrase: '和朋友一直逛到傍晚，再各自回家' },
        { letter: 'D', text: '从午饭玩到晚饭，散场还舍不得走。', phrase: '喜欢从午饭玩到晚饭，散场还舍不得走' }
      ]
    },
    {
      id: 'Q05',
      index: 5,
      dim: 'E',
      act: 'act2',
      time: '20:15',
      shortTitle: '每年一张合照',
      prompt: '你和老朋友每年都拍一张圣诞合照。今年轮到你提议，想怎么拍？',
      options: [
        { letter: 'A', text: '老位置、老动作，再添一张年度对比照。', phrase: '想在老位置摆老动作，再添一张年度对比照' },
        { letter: 'B', text: '保留老构图，换个小道具。', phrase: '保留熟悉的构图，只换一个应景的小道具' },
        { letter: 'C', text: '还去老地方，试一种没拍过的风格。', phrase: '在老地方尝试一种以前没拍过的风格' },
        { letter: 'D', text: '场地和拍法全换，今年拍成电影剧照。', phrase: '把场地和拍法全换掉，今年拍成电影剧照' }
      ]
    },
    {
      id: 'Q06',
      index: 6,
      dim: 'O',
      act: 'act2',
      time: '20:50',
      shortTitle: '出发前的地图',
      prompt: '明天去邻城看灯，车票买好了。睡前打开地图，上面大概有什么？',
      options: [
        { letter: 'A', text: '整条路线，每站待多久、几点折返都定了。', phrase: '提前排好了去邻城看灯的每一站和折返时间' },
        { letter: 'B', text: '几个想去的地方，排好了先后。', phrase: '把想去看的几处灯景排好了先后顺序' },
        { letter: 'C', text: '只标了一处最想去的地方。', phrase: '地图上只轻轻标了一处最想去的地方' },
        { letter: 'D', text: '只有到站信息，下车再看。', phrase: '只留了到站信息，打算下车后再随缘走' }
      ]
    },
    {
      id: 'Q07',
      index: 7,
      dim: 'S',
      act: 'act3',
      time: '21:30',
      shortTitle: '派对进行时',
      prompt: '派对过半，屋里有几拨人在聊天。回想你平时的样子，最可能是哪幅画面？',
      options: [
        { letter: 'A', text: '从厨房聊到阳台，几乎每一拨都聊过。', phrase: '在派对里从厨房聊到阳台，几乎每一拨都聊过' },
        { letter: 'B', text: '在两三拨人之间串门。', phrase: '自在地在两三拨朋友之间串门聊天' },
        { letter: 'C', text: '和一个投缘的人坐在沙发上聊了很久。', phrase: '和一个投缘的人坐在沙发上聊了很久' },
        { letter: 'D', text: '一个人在窗边喝东西，听屋里的笑声。', phrase: '独自站在窗边喝东西，安静听屋里的笑声' }
      ]
    },
    {
      id: 'Q08',
      index: 8,
      dim: 'E',
      act: 'act3',
      time: '22:05',
      shortTitle: '星星手作摊',
      prompt: '集市新开了手作摊，四种做法都能在半小时内做出一颗星。你挑哪种？',
      options: [
        { letter: 'A', text: '照着熟悉的步骤，折一颗拿手的纸星星。', phrase: '照着熟悉的步骤，稳稳折一颗拿手的纸星星' },
        { letter: 'B', text: '还是那颗纸星星，换个新花纹。', phrase: '沿用拿手的纸星星做法，只换一种新花纹' },
        { letter: 'C', text: '材料还是纸，试试第一次接触的编织法。', phrase: '选了从没用过的纸编织法来做星星' },
        { letter: 'D', text: '选连材料和工具都没见过的那一套。', phrase: '挑了连材料和工具都没见过的全新手作' }
      ]
    },
    {
      id: 'Q09',
      index: 9,
      dim: 'O',
      act: 'act3',
      time: '22:40',
      shortTitle: '拆开装饰盒',
      prompt: '彩球、铃铛和松果铺了一地。第一件装饰挂上树之前，你会先想好多少？',
      options: [
        { letter: 'A', text: '随手拿起一件，哪根树枝顺眼就挂哪根。', phrase: '装饰树时随手拿起一件，哪根树枝顺眼就挂哪根' },
        { letter: 'B', text: '先定哪件挂正中间，其他边挂边调。', phrase: '先定好正中间的那件挂饰，其余边挂边调' },
        { letter: 'C', text: '先定几个大挂件的位置，小的留到后面。', phrase: '先定好几个大挂件的位置，再慢慢补齐细节' },
        { letter: 'D', text: '先在地上试摆，每一层挂什么都心里有数。', phrase: '先在地上试摆，每一层挂什么都提前心里有数' }
      ]
    },
    {
      id: 'Q10',
      index: 10,
      dim: 'S',
      act: 'act4',
      time: '23:15',
      shortTitle: '街角的圣诞歌',
      prompt: '街头乐队奏起你最喜欢的歌。几个位置都听得很清楚，你想在哪儿听完？',
      options: [
        { letter: 'A', text: '独坐在临街的窗边。', phrase: '独坐在临街窗边安静听完整首圣诞歌' },
        { letter: 'B', text: '和一个人并肩靠在街角。', phrase: '和一个人并肩靠在街角听完那首歌' },
        { letter: 'C', text: '和三五好友围在栏杆旁。', phrase: '和三五好友围在栏杆旁一起听街头乐队' },
        { letter: 'D', text: '站进跟着节奏一起摇摆的人群里。', phrase: '站进跟着节奏一起摇摆的人群里听歌' }
      ]
    },
    {
      id: 'Q11',
      index: 11,
      dim: 'E',
      act: 'act4',
      time: '23:45',
      shortTitle: '毯子里的电影夜',
      prompt: '回到家，裹好毯子，准备看一部电影。你最可能按下哪一个播放键？',
      options: [
        { letter: 'A', text: '以前从没看过这种类型，今晚想试试。', phrase: '今晚特意点开一部以前从没看过的电影类型' },
        { letter: 'B', text: '没看过的导演拍的新片，题材是我喜欢的。', phrase: '挑了新导演的新片，题材刚好对胃口' },
        { letter: 'C', text: '喜欢的系列里还没看的那部续集。', phrase: '点开喜欢系列里还没看的那部续集' },
        { letter: 'D', text: '每年都重温，台词都快会背的那一部。', phrase: '又一次重温那部台词都快会背的老电影' }
      ]
    },
    {
      id: 'Q12',
      index: 12,
      dim: 'O',
      act: 'act4',
      time: '00:10',
      shortTitle: '剩下的三小时',
      prompt: '圣诞假期还剩三小时。想烤饼干、写卡片、看书，做不完也没关系。你会怎么过？',
      options: [
        { letter: 'A', text: '跟着当下的兴致走，想换就换。', phrase: '最后三小时跟着当下的兴致走，想换就换' },
        { letter: 'B', text: '只定先做哪一件，做完再说。', phrase: '只定下第一件要做的事，做完再看心情' },
        { letter: 'C', text: '先排个顺序，每件做多久随意。', phrase: '先把想做的三件事排好顺序，节奏随心' },
        { letter: 'D', text: '大致分好每件事的时间，再留一点空档。', phrase: '把最后三小时大致分好时段，再留出一点空档' }
      ]
    }
  ];

  // 三个偏好维度的名称与极点文案
  const DIMENSIONS = {
    S: {
      key: 'S',
      name: '社交温度',
      short: '社交',
      negLabel: '静谧',
      posLabel: '热闹',
      negDesc: '偏爱独处或小范围的深聊',
      posDesc: '喜欢被笑声与人群围绕',
      tieRefQid: 'Q07',
      tieRefName: '第 7 题「派对进行时」'
    },
    E: {
      key: 'E',
      name: '体验倾向',
      short: '探索',
      negLabel: '眷恋',
      posLabel: '探索',
      negDesc: '珍惜熟悉与可重复的小幸福',
      posDesc: '向往新鲜未知的冬日奇遇',
      tieRefQid: 'Q08',
      tieRefName: '第 8 题「星星手作摊」'
    },
    O: {
      key: 'O',
      name: '生活节奏',
      short: '秩序',
      negLabel: '随性',
      posLabel: '有序',
      negDesc: '习惯为当下与偶遇留出余白',
      posDesc: '喜欢提前把浪漫安排妥当',
      tieRefQid: 'Q06',
      tieRefName: '第 6 题「出发前的地图」'
    }
  };

  // 八棵树完整档案（忠实源自 Obsidian《八棵树》各篇笔记 + 油画画册精确树顶星坐标）
  const TREES = {
    neon: {
      id: 'neon',
      code: 'NO. 01',
      name: '霓虹树',
      enName: 'The Neon Tree',
      archetype: '天生的主角',
      location: '繁华都市的摩天大楼之间',
      locationLine: '你矗立在繁华都市的摩天大楼之间。',
      signature: '我喜欢把那些说起来很疯狂的事，一件件变成真的。',
      tags: ['主角感', '野心与浪漫', '行动派'],
      prefs: { S: '+', E: '+', O: '+' },
      prefLabels: ['热闹', '探索', '有序'],
      palette: {
        bgTop: '#131A26',
        bgBottom: '#1C222D',
        accent: '#E6C285',
        accentSoft: 'rgba(230, 194, 133, 0.14)',
        secondary: '#7B95BA',
        glow: 'rgba(230, 194, 133, 0.22)',
        horizonGlow: 'rgba(218, 174, 114, 0.12)',
        textLight: '#F7F1E7'
      },
      summary: '你是城市中央那棵需要无数盏灯才能装点完成的圣诞树。',
      insights: {
        charm: '你喜欢新鲜的体验，也有把想法付诸行动的耐心。朋友随口说的一句「什么时候我们一起去」，可能第二天就会变成你发来的完整行程。',
        habit: '习惯自己把场面撑起来，有时明明已经很累了，还是会下意识接过策划和收尾的工作。',
        comfort: '你享受生活热烈展开的样子。只是偶尔，你也希望有人替你安排好一切，让你安心做一次被邀请的人。'
      },
      neighbors: { S: 'aurora', E: 'clock', O: 'sea' },
      apexPct: { x: 50.0, y: 32.5 }
    },
    sea: {
      id: 'sea',
      code: 'NO. 02',
      name: '海风树',
      enName: 'The Sea Breeze Tree',
      archetype: '自由的快乐制造者',
      location: '热带海岸边的落日海滩',
      locationLine: '你生长在十二月依然有阳光的海岸边。',
      signature: '谁规定圣诞节一定要下雪？',
      tags: ['自由灵魂', '快乐小狗', '人生体验派'],
      prefs: { S: '+', E: '+', O: '-' },
      prefLabels: ['热闹', '探索', '随性'],
      palette: {
        bgTop: '#16232D',
        bgBottom: '#231D22',
        accent: '#E99B7B',
        accentSoft: 'rgba(233, 155, 123, 0.15)',
        secondary: '#7AA6B6',
        glow: 'rgba(233, 155, 123, 0.22)',
        horizonGlow: 'rgba(236, 156, 116, 0.16)',
        textLight: '#F8F2EA'
      },
      summary: '别人已经裹上厚厚的围巾，你还在邀请朋友去海边看日落。',
      insights: {
        charm: '你喜欢生活里的意外，喜欢临时起意，也喜欢一群人因为一个荒唐的念头出发。你的快乐有一种让人跟着松弛下来的感染力。',
        habit: '当一件本来很喜欢的事情变成必须打卡的固定日程，你可能会突然就没那么想去了。',
        comfort: '不需要太严密的安排，留一点被海风吹乱计划的空隙，和能随时接住你脑洞的人在一起最自在。'
      },
      neighbors: { S: 'roam', E: 'market', O: 'neon' },
      apexPct: { x: 53.6, y: 33.2 }
    },
    clock: {
      id: 'clock',
      code: 'NO. 03',
      name: '钟楼树',
      enName: 'The Clocktower Tree',
      archetype: '浪漫的秩序守护者',
      location: '欧洲小镇中央的钟楼广场',
      locationLine: '你是老城广场上每年都会准时亮起的圣诞树。',
      signature: '希望十年以后，这张合照里依然一个人都不少。',
      tags: ['仪式感天花板', '朋友圈主理人', '念旧'],
      prefs: { S: '+', E: '-', O: '+' },
      prefLabels: ['热闹', '眷恋', '有序'],
      palette: {
        bgTop: '#1E1922',
        bgBottom: '#241B1E',
        accent: '#DCAC75',
        accentSoft: 'rgba(220, 172, 117, 0.14)',
        secondary: '#A65460',
        glow: 'rgba(220, 172, 117, 0.20)',
        horizonGlow: 'rgba(182, 108, 96, 0.14)',
        textLight: '#F6EFE7'
      },
      summary: '你喜欢把重要的人聚在一起，记得每一年的传统，也愿意花心思让大家拥有共同的回忆。',
      insights: {
        charm: '那些朋友们习以为常的美好时刻，背后常常有你的精心准备。你是人群里最可靠的定心丸，总能把普通日子过成值得收藏的节点。',
        habit: '当别人临时取消约定或忘记某个小传统时，你可能会比表面上表现出来的更失落一点。',
        comfort: '和珍惜约定、愿意准时赴约的老朋友待在一起，听彼此认真回应你的每一次用心，最能让你回血。'
      },
      neighbors: { S: 'hearth', E: 'neon', O: 'market' },
      apexPct: { x: 50.0, y: 33.8 }
    },
    market: {
      id: 'market',
      code: 'NO. 04',
      name: '微醺树',
      enName: 'The Mulled Wine Tree',
      archetype: '人间烟火收藏家',
      location: '飘着热红酒香气的圣诞集市',
      locationLine: '你是圣诞集市里那棵挂满暖黄色小灯的树。',
      signature: '老地方见。几个人？到了再数。',
      tags: ['松弛感', '人间烟火', '快乐搭子'],
      prefs: { S: '+', E: '-', O: '-' },
      prefLabels: ['热闹', '眷恋', '随性'],
      palette: {
        bgTop: '#1A1C22',
        bgBottom: '#261D17',
        accent: '#E8A866',
        accentSoft: 'rgba(232, 168, 102, 0.15)',
        secondary: '#B8764D',
        glow: 'rgba(232, 168, 102, 0.22)',
        horizonGlow: 'rgba(224, 146, 86, 0.16)',
        textLight: '#F8F0E5'
      },
      summary: '周围有刚出炉的面包、热红酒，还有不知道从哪里传来的笑声。',
      insights: {
        charm: '你喜欢一群熟悉的人聚在一起，不用特意找话题，随便聊聊就能度过一个很好的晚上。和你待在一起，连空气都变得暖和。',
        habit: '常常嘴上说着「待会儿就走」，结果因为一壶热饮或一句闲聊，又顺其自然多待了两小时。',
        comfort: '你对幸福的要求很具体：饭要趁热吃，朋友要经常见，快乐最好今天就发生。'
      },
      neighbors: { S: 'pine', E: 'sea', O: 'clock' },
      apexPct: { x: 50.2, y: 31.0 }
    },
    aurora: {
      id: 'aurora',
      code: 'NO. 05',
      name: '极光树',
      enName: 'The Aurora Tree',
      archetype: '清醒的理想主义者',
      location: '北纬 68° 极光下的寂静雪原',
      locationLine: '你生长在北纬 68° 的寂静雪原。',
      signature: '为了十分钟的浪漫，我可以提前做三个月的攻略。',
      tags: ['清醒浪漫', '精神独立', '理想主义'],
      prefs: { S: '-', E: '+', O: '+' },
      prefLabels: ['静谧', '探索', '有序'],
      palette: {
        bgTop: '#101829',
        bgBottom: '#161C2E',
        accent: '#7BD8C2',
        accentSoft: 'rgba(123, 216, 194, 0.14)',
        secondary: '#9A90E0',
        glow: 'rgba(123, 216, 194, 0.20)',
        horizonGlow: 'rgba(130, 120, 212, 0.14)',
        textLight: '#EFF6F4'
      },
      summary: '你独自站在世界尽头的雪山上，等待一场极光。',
      insights: {
        charm: '你有自己的精神世界，喜欢探索未知，也习惯提前为向往的生活做好准备。你把浪漫当成了一件值得认真对待的事。',
        habit: '别人看到的是你朋友圈里一张漂亮的照片，只有你知道备忘录里还躺着三套不同的追光路线和备选方案。',
        comfort: '给你足够安静的独处空间去构思下一场远行，再遇上一个能安静并肩看同一片星空的人，就刚刚好。'
      },
      neighbors: { S: 'neon', E: 'hearth', O: 'roam' },
      apexPct: { x: 50.0, y: 32.6 }
    },
    roam: {
      id: 'roam',
      code: 'NO. 06',
      name: '漫游树',
      enName: 'The Wanderer Tree',
      archetype: '不被定义的灵魂',
      location: '通往远方的旷野公路旁',
      locationLine: '你长在一条没有名字的旷野公路旁。',
      signature: '今晚走哪条路？那条没走过的。',
      tags: ['旷野人格', '独自出发', '不可定义'],
      prefs: { S: '-', E: '+', O: '-' },
      prefLabels: ['静谧', '探索', '随性'],
      palette: {
        bgTop: '#181E28',
        bgBottom: '#241F24',
        accent: '#E0ABA9',
        accentSoft: 'rgba(224, 171, 169, 0.14)',
        secondary: '#829CB8',
        glow: 'rgba(224, 171, 169, 0.20)',
        horizonGlow: 'rgba(226, 160, 152, 0.15)',
        textLight: '#F5F0EE'
      },
      summary: '你享受独自探索世界的感觉，偶尔也会因为一扇好看的窗户改变原本的目的地。',
      insights: {
        charm: '比起一个确定的终点，你更喜欢拥有随时改变方向的权利。你身上有一种不被框架束缚的洒脱与轻盈。',
        habit: '出发前很少把计划写满，有时候连自己也不知道下一站会停在哪个街角，但往往总能撞见惊喜。',
        comfort: '一个人戴着耳机漫无目的地散步是最好的充电方式；如果有人愿意不问终点地陪你一起迷路，那当然也很好。'
      },
      neighbors: { S: 'sea', E: 'pine', O: 'aurora' },
      apexPct: { x: 59.4, y: 29.2 }
    },
    hearth: {
      id: 'hearth',
      code: 'NO. 07',
      name: '壁炉树',
      enName: 'The Hearth Tree',
      archetype: '长情的温柔主义者',
      location: '下雪天的小木屋壁炉旁',
      locationLine: '你是壁炉旁那棵每年都会被认真装饰的圣诞树。',
      signature: '每年都看同一部电影，最好身边也是同一个人。',
      tags: ['长情', '小范围发光', '冬日限定温柔'],
      prefs: { S: '-', E: '-', O: '+' },
      prefLabels: ['静谧', '眷恋', '有序'],
      palette: {
        bgTop: '#1B1512',
        bgBottom: '#241A15',
        accent: '#E29A7D',
        accentSoft: 'rgba(226, 154, 125, 0.15)',
        secondary: '#EFE0CC',
        glow: 'rgba(226, 154, 125, 0.22)',
        horizonGlow: 'rgba(218, 128, 88, 0.15)',
        textLight: '#F9F2EA'
      },
      summary: '你喜欢熟悉的环境、稳定的关系，以及那些可以重复很多次的小幸福。',
      insights: {
        charm: '你愿意提前准备好喜欢的食物，把重要的日子留给重要的人。你的世界可能没有那么拥挤，但每一个位置都有它的意义。',
        habit: '面对过于嘈杂或充满变数的场合容易快速耗电，心底悄悄期待的，其实是一句不用客套的「我回来了」。',
        comfort: '小范围的深交与安稳的日常就是你的避风港。你所期待的浪漫，是很多年以后，依然有人记得回家。'
      },
      neighbors: { S: 'clock', E: 'aurora', O: 'pine' },
      apexPct: { x: 50.6, y: 29.0 }
    },
    pine: {
      id: 'pine',
      code: 'NO. 08',
      name: '原野松',
      enName: 'The Wild Pine',
      archetype: '自洽的自然主义者',
      location: '白雪覆盖的原始森林深处',
      locationLine: '你是森林深处那棵未经修剪的野生松树。',
      signature: '别催我开花，我是棵松树。',
      tags: ['天然去雕饰', '自洽', '低耗能生活'],
      prefs: { S: '-', E: '-', O: '-' },
      prefLabels: ['静谧', '眷恋', '随性'],
      palette: {
        bgTop: '#11181B',
        bgBottom: '#192226',
        accent: '#C4D9D2',
        accentSoft: 'rgba(196, 217, 210, 0.14)',
        secondary: '#E4ECEA',
        glow: 'rgba(196, 217, 210, 0.18)',
        horizonGlow: 'rgba(176, 198, 206, 0.12)',
        textLight: '#F2F6F5'
      },
      summary: '没有彩灯，没有蝴蝶结，也没有人规定你应该长成什么样子。',
      insights: {
        charm: '你喜欢按照自己的节奏生活，享受熟悉而简单的日常。一顿舒服的晚饭，一个没有安排的周末，就足以让你感到满足。',
        habit: '对过度的社交寒暄和无意义的追赶天然免疫，宁愿在自己的角落慢慢积蓄能量。',
        comfort: '不用迎合谁的期待去发光。等第一场雪落下来，你自然就拥有了整个冬天的装饰。'
      },
      neighbors: { S: 'market', E: 'roam', O: 'hearth' },
      apexPct: { x: 51.2, y: 29.6 }
    }
  };

  // 六颗树顶星（不计分，表达「想成为的自己」，附专属极简回信）
  const STARS = [
    {
      id: 'courage',
      name: '勇气之星',
      short: '敢于出发',
      wish: '希望明年的我，敢于做真正想做的事。',
      posterWish: '愿你明年，敢于做真正想做的事。',
      reply: '不必等所有风浪都停歇。明年只要比今年多迈出半步，这颗星就已经替你亮过。',
      color: '#F2CA7E',
      glow: 'rgba(242, 202, 126, 0.42)',
      shape: 'four-point'
    },
    {
      id: 'love',
      name: '爱之星',
      short: '双向奔赴',
      wish: '希望明年的我，拥有坚定而双向的爱。',
      posterWish: '愿你明年，拥有坚定而双向的爱。',
      reply: '愿你给出的温柔都有回音，不必小心试探，也能在某个寻常傍晚被稳稳接住。',
      color: '#EF9EB0',
      glow: 'rgba(239, 158, 176, 0.40)',
      shape: 'rose-star'
    },
    {
      id: 'freedom',
      name: '自由之星',
      short: '选择生活',
      wish: '希望明年的我，拥有更多选择生活的权利。',
      posterWish: '愿你明年，拥有更多选择生活的权利。',
      reply: '愿你有随时出发的底气，也有随时停下来歇脚的余裕，把日程表还给自己。',
      color: '#8CD7E8',
      glow: 'rgba(140, 215, 232, 0.42)',
      shape: 'compass-star'
    },
    {
      id: 'peace',
      name: '平静之星',
      short: '不再内耗',
      wish: '希望明年的我，不再为那么多事情内耗。',
      posterWish: '愿你明年，不再为那么多事情内耗。',
      reply: '把不属于你的喧嚣关在窗外。明年愿你睡得更沉一点，醒来时心里轻盈一点。',
      color: '#E8ECF2',
      glow: 'rgba(232, 236, 242, 0.42)',
      shape: 'halo-star'
    },
    {
      id: 'dream',
      name: '梦想之星',
      short: '靠近理想',
      wish: '希望明年的我，离理想中的自己更近一点。',
      posterWish: '愿你明年，离理想中的自己更近一点。',
      reply: '那些在心里悄悄存了很久的念头，明年都会在某个转角慢慢长出轮廓。',
      color: '#BFA4F2',
      glow: 'rgba(191, 164, 242, 0.42)',
      shape: 'eight-point'
    },
    {
      id: 'luck',
      name: '幸运之星',
      short: '好事发生',
      wish: '希望明年的我，有许多意想不到的好事发生。',
      posterWish: '愿你明年，有许多意想不到的好事发生。',
      reply: '愿刚好赶上的绿灯、不期而遇的好天气和意料之外的好消息，都偏向你这边。',
      color: '#F5DF87',
      glow: 'rgba(245, 223, 135, 0.42)',
      shape: 'spark-star'
    }
  ];

  // 专属双人对话（无序键：alphabetical sort by tree id joined with '+'）
  // 覆盖 PRD 指定的全部 4 组秩序邻树专属对话 + 极光×海风 等额外精选组合
  const DUO_DIALOGUES = {
    'aurora+roam': {
      tag: '灵魂同频',
      line: '极光树与漫游树看同一片星空，一个做攻略，一个负责迷路。'
    },
    'aurora+sea': {
      tag: '奇妙互补',
      line: '海风树负责让你临时起意，极光树负责让这场冒险真的发生。'
    },
    'neon+sea': {
      tag: '并肩同频',
      line: '霓虹树把疯狂的念头排进日程，海风树在出发前临时多加了一站日落。'
    },
    'clock+market': {
      tag: '暖冬搭档',
      line: '钟楼树准时订好了老地方的座位，微醺树负责把整晚的气氛聊到舍不得散场。'
    },
    'hearth+pine': {
      tag: '安静默契',
      line: '壁炉树煮好两杯热饮，原野松安静坐在雪光里——一句话不说，也很舒服。'
    },
    'aurora+hearth': {
      tag: '一远一近',
      line: '极光树带回来远方的风景，壁炉树永远替它留着一盏回家的灯。'
    },
    'aurora+neon': {
      tag: '一静一热',
      line: '霓虹树在城市中央发光，极光树在雪原静静追光，却同样把浪漫认真落到实处。'
    },
    'clock+hearth': {
      tag: '温柔守约',
      line: '钟楼树守着一群人的年度合照，壁炉树守着两个人的旧电影，都把长情刻进了时间里。'
    },
    'market+pine': {
      tag: '松弛知己',
      line: '微醺树在集市的笑声里自在晃悠，原野松在森林里慢慢呼吸，谁都不会催对方赶路。'
    },
    'roam+sea': {
      tag: '自由拍档',
      line: '海风树拉着一群人冲向海滩，漫游树沿着无名公路拐弯，风吹到哪里，你们就在哪里过节。'
    }
  };

  /**
   * 生成两棵树的对照文案（严格遵循 PRD：先查专属对话，再按同款 / 秩序→探索→社交差异模板）
   */
  function getDuoComparison(treeIdA, treeIdB) {
    const a = TREES[treeIdA];
    const b = TREES[treeIdB];
    if (!a || !b) return null;

    if (a.id === b.id) {
      return {
        mode: 'same',
        tag: '两棵同款树',
        title: a.name + ' × ' + b.name,
        line: '两棵' + a.name + '在同一个冬夜相遇——不用多解释，你们刚好都懂彼此最舒服的过节方式。'
      };
    }

    const pairKey = [a.id, b.id].sort().join('+');
    if (DUO_DIALOGUES[pairKey]) {
      return {
        mode: 'curated',
        tag: DUO_DIALOGUES[pairKey].tag,
        title: a.name + ' × ' + b.name,
        line: DUO_DIALOGUES[pairKey].line
      };
    }

    // 按 PRD 优先取差异维度：秩序 O -> 探索 E -> 社交 S
    if (a.prefs.O !== b.prefs.O) {
      const orderedTree = a.prefs.O === '+' ? a : b;
      const spontaneousTree = a.prefs.O === '-' ? a : b;
      return {
        mode: 'diff-O',
        tag: '一紧一松的默契',
        title: a.name + ' × ' + b.name,
        line: orderedTree.name + '提前把路线和细节稳稳兜底，' + spontaneousTree.name + '负责在转角捡起计划之外的惊喜。'
      };
    }
    if (a.prefs.E !== b.prefs.E) {
      const exploreTree = a.prefs.E === '+' ? a : b;
      const cherishTree = a.prefs.E === '-' ? a : b;
      return {
        mode: 'diff-E',
        tag: '新奇与熟悉',
        title: a.name + ' × ' + b.name,
        line: exploreTree.name + '总能发现没去过的新地方，' + cherishTree.name + '则记得把值得反复回味的瞬间留下来。'
      };
    }
    // 社交 S 差异
    const livelyTree = a.prefs.S === '+' ? a : b;
    const quietTree = a.prefs.S === '-' ? a : b;
    return {
      mode: 'diff-S',
      tag: '一热一静的圣诞夜',
      title: a.name + ' × ' + b.name,
      line: livelyTree.name + '把冬夜点亮得热热闹闹，' + quietTree.name + '在灯火边留出一块可以安静喘息的角落。'
    };
  }

  // PRD 验收用的 5 组标准测试样例（用于极简试测抽屉）
  const PILOT_PRESETS = [
    { label: '极光树 (无平分)', code: 'DAB BDA DCC BAB', note: 'S−8 / E+10 / O+4' },
    { label: '漫游树 / 极光树 (2 并列)', code: 'DAB BDC DCC BAB', note: 'S−8 / E+10 / O=0' },
    { label: '漫游树 (无平分)', code: 'DAB BDD DCC BAB', note: 'S−8 / E+10 / O−2' },
    { label: '钟楼树 (4 并列)', code: 'AAA AAA AAA AAB', note: 'S=0 / E=0 / O+2' },
    { label: '钟楼树 (8 均衡)', code: 'AAA AAA AAA AAA', note: 'S=0 / E=0 / O=0' }
  ];

  globalScope.ChristmasTreeData = {
    ACTS: ACTS,
    QUESTIONS: QUESTIONS,
    DIMENSIONS: DIMENSIONS,
    TREES: TREES,
    TREE_LIST: ['neon', 'sea', 'clock', 'market', 'aurora', 'roam', 'hearth', 'pine'],
    STARS: STARS,
    DUO_DIALOGUES: DUO_DIALOGUES,
    PILOT_PRESETS: PILOT_PRESETS,
    getDuoComparison: getDuoComparison
  };
})(typeof window !== 'undefined' ? window : globalThis);
