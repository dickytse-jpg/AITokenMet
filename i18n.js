(function () {
  'use strict';

  const SUPPORTED_LANGS = ['zh-HK', 'zh-CN', 'en'];

  function normalizeLang(raw) {
    if (!raw) return 'zh-HK';
    const s = String(raw).trim().toLowerCase();
    if (s === 'en' || s.startsWith('en-')) return 'en';
    if (s === 'zh-cn' || s === 'zh-hans' || s === 'zh-sg' || s === 'cn' || s === 'sc') return 'zh-CN';
    return 'zh-HK';
  }

  // Ordered phrase & terminology map (Hong Kong Traditional -> Mainland Simplified)
  const PHRASES_ZH_CN = [
    ['寫 Code', '写代码'],
    ['寫Code', '写代码'],
    ['寫程式', '写代码'],
    ['雲端儲存', '云端存储'],
    ['支援', '支持'],
    ['搜尋', '搜索'],
    ['雲端容量', '云端容量'],
    ['雲端空間', '云端空间'],
    ['雲端節點', '云端节点'],
    ['廣東話', '粤语'],
    ['著數', '福利'],
    ['最抵著數', '超值福利'],
    ['最抵用', '最划算'],
    ['最抵', '最划算'],
    ['咁抵', '这么划算'],
    ['慳返', '省下'],
    ['慳錢', '省钱'],
    ['慳達', '节省达'],
    ['慳約', '约省'],
    ['慳 ', '省 '],
    ['減價', '降价'],
    ['平價', '平价'],
    ['全場最平', '全场最低价'],
    ['比 Plus 平', '比 Plus 便宜'],
    ['平一半', '便宜一半'],
    ['平 25%', '便宜 25%'],
    ['遠平於', '远低于'],
    ['計算機', '计算器'],
    ['快取命中', '缓存命中'],
    ['快取折扣', '缓存折扣'],
    ['快取', '缓存'],
    ['檔案', '文件'],
    ['預設', '默认'],
    ['電郵', '邮箱'],
    ['連結', '链接'],
    ['帳號', '账号'],
    ['帳戶', '账户'],
    ['私隱', '隐私'],
    ['聯絡', '联系'],
    ['滑動窗口', '滑动窗口'],
    ['軟件', '软件'],
    ['網絡', '网络'],
    ['資訊', '资讯'],
    ['藍剔', '蓝标认证'],
    ['搵文獻', '找文献'],
    ['溫書測驗', '复习测验'],
    ['溫書', '复习'],
    ['老作', '编造'],
    ['單係', '仅'],
    ['唔確定', '不确定'],
    ['唔會', '不会'],
    ['睇 ', '看 '],
    ['一眼睇清', '一眼看清'],
    ['高併發', '高并发'],
    ['併發', '并发'],
    ['折實價', '折后价'],
    ['折實', '折后'],
    ['月繳', '月付'],
    ['年繳', '年付'],
    ['合拼包', '组合包'],
    ['免責聲明', '免责声明'],
    ['實測回報', '实测反馈'],
    ['回報', '反馈'],
    ['透過', '通过'],
    ['繁體中文', '繁体中文'],
    ['繁體', '繁体'],
    ['簡體', '简体'],
    ['幾蚊港幣', '几港元'],
    ['唔', '不'],
    ['嘅', '的'],
    ['喺', '在'],
    ['睇', '看'],
    ['搵', '找'],
    ['慳', '省'],
    ['仲', '还']
  ];

  // Character-level Traditional -> Simplified map covering every Traditional CJK glyph in AITokenMet
  const T_CHARS = '並乾亞優儲充內兩別刪則創劃務動區協即卻歷壓參叢雙台發可啟單嚴回國圖團型執基報場壓夥奧學寧實寫寶專尋對導屬嶼嵌帳帶幣幫廣廳延強彈當復徹態慣應戶扣擴擁採揀換搭擎據擬擺數斷於旗既時智暢書曾會服權東松析查核格檢檻樓標樣模機欠次歐民沒沿決流消清減渠測港溫滑潛潤瀏灣火為無然照煩熱爾牆獨獻率現理生產當疑登盟盡監眾研確碼礎社私秒稅程稱積穩究空窗立章端符第筆等策算管節篇篩簽精紀約紅納級素索累細紹結絕絡統經綜綠維網線編練總繁繳續置署美義習翻老考耗聞聯聲職臨與興般艦英華萬著蓋薦藍處號融術衡補製複覆見規視覺覽觀解言訂計訊訓記訪設註評詢試話該詳認語說課調請論諾講證識譯議護讀變財責貴買費貼資賞質賴購超趣跨跳蹤軟較載輔輕輯輸轉辦返追退送這通連週進遇運過道達遠適遲選避還邊邏郵配重金銷錄錢鍵鎖長門閉開間閱關阱附降限除陳陷隊階際障險隱集雜難雲零電需露非音響頁頂項順須預頻題額願類顧風餘首馬騰驗體鬆麼黃點價係僅像傳備優傷傾償元兇免個們倒候值停偏偽偶';
  const S_CHARS = '并干亚优储充内两别删则创划务动区协即却历压参丛双台发可启单严回国图团型执基报场压伙奥学宁实写宝专寻对导属屿嵌帐带币帮广厅延强弹当复彻态惯应户扣扩拥采拣换搭擎据拟摆数断于旗既时智畅书曾会服权东松析查核格检槛楼标样模机欠次欧民没沿决流消清减渠测港温滑潜润浏湾火为无然照烦热尔墙独献率现理生产当疑登盟尽监众研确码础社私秒税程称积稳究空窗立章端符第笔等策算管节篇筛签精纪约红纳级素索累细绍结绝络统经综绿维网线编练总繁缴续置署美义习翻老考耗闻联声职临与兴般舰英华万着盖荐蓝处号融术衡补制复覆见规视觉览观解言订计讯训记访设注评询试话该详认语说课调请论诺讲证识译议护读变财责贵买费贴资赏质赖购超趣跨跳踪软较载辅轻辑输转办返追退送这通连周进遇运过道达远适迟选避还边逻邮配重金销录钱键锁长门闭开间阅关阱附降限除陈陷队阶际障险隐集杂难云零电需露非音响页顶项顺须预频题额愿类顾风余首马腾验体松么黄点价系仅像传备优伤倾偿元凶免个们倒候值停偏伪偶';

  const CHAR_MAP = Object.create(null);
  for (let i = 0; i < T_CHARS.length; i++) {
    CHAR_MAP[T_CHARS[i]] = S_CHARS[i];
  }
  // Additional explicit 1-to-1 mappings from the extracted 721-char audit
  Object.assign(CHAR_MAP, {
    '併': '并', '來': '来', '併': '并', '匯': '汇', '勾': '勾', '區': '区',
    '升': '升', '協': '协', '卻': '却', '參': '参', '只': '只', '合': '合',
    '員': '员', '哪': '哪', '商': '商', '問': '问', '嗎': '吗', '器': '器',
    '嚴': '严', '圖': '图', '團': '团', '填': '填', '壓': '压', '夥': '伙',
    '夾': '夹', '獎': '奖', '學': '学', '實': '实', '寫': '写', '對': '对',
    '導': '导', '尋': '寻', '專': '专', '將': '将', '層': '层', '屬': '属',
    '師': '师', '幣': '币', '年': '年', '幾': '几', '庫': '库', '庭': '庭',
    '廠': '厂', '廣': '广', '強': '强', '彈': '弹', '後': '后', '從': '从',
    '復': '复', '徹': '彻', '惱': '恼', '態': '态', '慣': '惯', '慮': '虑',
    '憶': '忆', '應': '应', '成': '成', '戲': '戏', '戶': '户', '投': '投',
    '折': '折', '據': '据', '擴': '扩', '擬': '拟', '擺': '摆', '擇': '择',
    '擊': '击', '擠': '挤', '擔': '担', '收': '收', '數': '数', '斷': '断',
    '於': '于', '時': '时', '晰': '晰', '智': '智', '暢': '畅', '書': '书',
    '會': '会', '期': '期', '東': '东', '桿': '杆', '條': '条', '梯': '梯',
    '業': '业', '極': '极', '榜': '榜', '構': '构', '檔': '档', '檢': '检',
    '檻': '槛', '權': '权', '款': '款', '歐': '欧', '歷': '历', '歸': '归',
    '沒': '没', '活': '活', '流': '流', '海': '海', '消': '消', '減': '减',
    '渠': '渠', '測': '测', '港': '港', '源': '源', '準': '准', '溫': '温',
    '滑': '滑', '潛': '潜', '潤': '润', '瀏': '浏', '灣': '湾', '為': '为',
    '無': '无', '然': '然', '照': '照', '煩': '烦', '熟': '熟', '熱': '热',
    '爾': '尔', '牆': '墙', '狀': '状', '獎': '奖', '獨': '独', '獻': '献',
    '現': '现', '產': '产', '留': '留', '當': '当', '發': '发', '盟': '盟',
    '盡': '尽', '監': '监', '睇': '看', '確': '确', '碼': '码', '礎': '础',
    '社': '社', '私': '私', '積': '积', '穩': '稳', '節': '节', '篩': '筛',
    '簽': '签', '精': '精', '系': '系', '紀': '纪', '約': '约', '紅': '红',
    '納': '纳', '級': '级', '素': '素', '索': '索', '累': '累', '細': '细',
    '紹': '绍', '結': '结', '絕': '绝', '絡': '络', '統': '统', '經': '经',
    '綜': '综', '綠': '绿', '維': '维', '網': '网', '線': '线', '編': '编',
    '練': '练', '總': '总', '繁': '繁', '繳': '缴', '續': '续', '義': '义',
    '習': '习', '翻': '翻', '聯': '联', '聲': '声', '職': '职', '脫': '脱',
    '臨': '临', '與': '与', '興': '兴', '艦': '舰', '華': '华', '萬': '万',
    '蓋': '盖', '薦': '荐', '藍': '蓝', '處': '处', '號': '号', '術': '术',
    '補': '补', '製': '制', '複': '复', '覆': '覆', '見': '见', '規': '规',
    '視': '视', '覺': '觉', '覽': '览', '觀': '观', '計': '计', '訊': '讯',
    '訓': '训', '訪': '访', '設': '设', '註': '注', '評': '评', '詢': '询',
    '試': '试', '話': '话', '該': '该', '詳': '详', '認': '认', '語': '语',
    '說': '说', '課': '课', '調': '调', '請': '请', '論': '论', '諾': '诺',
    '講': '讲', '證': '证', '識': '识', '譯': '译', '議': '议', '護': '护',
    '讀': '读', '變': '变', '財': '财', '責': '责', '貴': '贵', '買': '买',
    '費': '费', '貼': '贴', '資': '资', '賞': '赏', '質': '质', '賴': '赖',
    '購': '购', '躍': '跃', '蹤': '踪', '軟': '软', '較': '较', '載': '载',
    '輔': '辅', '輕': '轻', '輯': '辑', '輸': '输', '轉': '转', '辦': '办',
    '這': '这', '連': '连', '週': '周', '進': '进', '運': '运', '過': '过',
    '達': '达', '遠': '远', '適': '适', '遲': '迟', '選': '选', '還': '还',
    '邊': '边', '邏': '逻', '郵': '邮', '錢': '钱', '銷': '销', '錄': '录',
    '鍵': '键', '鎖': '锁', '長': '长', '門': '门', '閉': '闭', '開': '开',
    '間': '间', '閱': '阅', '關': '关', '隊': '队', '階': '阶', '際': '际',
    '險': '险', '隱': '隐', '雜': '杂', '難': '难', '雲': '云', '電': '电',
    '頁': '页', '頂': '顶', '項': '项', '順': '顺', '須': '须', '預': '预',
    '頻': '频', '題': '题', '額': '额', '願': '愿', '類': '类', '顧': '顾',
    '風': '风', '餘': '余', '馬': '马', '騰': '腾', '驗': '验', '體': '体',
    '鬆': '松', '麼': '么', '黃': '黄', '點': '点', '臺': '台', '雙': '双',
    '個': '个', '們': '们', '價': '价', '億': '亿', '優': '优', '儲': '储',
    '免費': '免费', '動': '动', '務': '务', '創': '创', '則': '则', '剛': '刚',
    '劑': '剂', '勞': '劳', '區': '区', '賣': '卖', '隻': '只', '佔': '占',
    '遊': '游', '樂': '乐', '繪': '绘', '畫': '画', '影': '影', '載': '载',
    '裝': '装', '刪': '删', '帶': '带', '張': '张', '總': '总', '態': '态',
    '愛': '爱', '機': '机', '權': '权', '條': '条', '樹': '树', '樣': '样',
    '標': '标', '樓': '楼', '歡': '欢', '歲': '岁', '歷': '历', '氣': '气',
    '決': '决', '沒': '没', '滿': '满', '準': '准', '點': '点', '營': '营',
    '爭': '争', '爾': '尔', '當': '当', '異': '异', '療': '疗', '瘋': '疯',
    '盡': '尽', '監': '监', '睜': '睁', '眾': '众', '離': '离', '種': '种',
    '稱': '称', '穩': '稳', '節': '节', '範': '范', '籌': '筹', '簽': '签',
    '簡': '简', '類': '类', '紛': '纷', '紙': '纸', '給': '给', '統': '统',
    '終': '终', '組': '组', '繪': '绘', '繼': '继', '續': '续', '繳': '缴',
    '置': '置', '罰': '罚', '耀': '耀', '聽': '听', '聯': '联', '腳': '脚',
    '臉': '脸', '舉': '举', '舊': '旧', '與': '与', '興': '兴', '艙': '舱',
    '節': '节', '獲': '获', '藍': '蓝', '藏': '藏', '處': '处', '虧': '亏',
    '裝': '装', '補': '补', '覺': '觉', '觀': '观', '證': '证', '議': '议',
    '讀': '读', '讓': '让', '財': '财', '責': '责', '貴': '贵', '貸': '贷',
    '貿': '贸', '賺': '赚', '贈': '赠', '趕': '赶', '跡': '迹', '踐': '践',
    '躍': '跃', '車': '车', '較': '较', '輸': '输', '轉': '转', '辦': '办',
    '辭': '辞', '選': '选', '遺': '遗', '醫': '医', '釋': '释', '針': '针',
    '錢': '钱', '錯': '错', '鐘': '钟', '鑑': '鉴', '鑽': '钻', '閃': '闪',
    '隊': '队', '際': '际', '隨': '随', '險': '险', '隱': '隐', '雖': '虽',
    '雙': '双', '雜': '杂', '雞': '鸡', '離': '离', '雲': '云', '電': '电',
    '靜': '静', '響': '响', '頁': '页', '項': '项', '順': '顺', '須': '须',
    '預': '预', '領': '领', '頻': '频', '題': '题', '類': '类', '顧': '顾',
    '飛': '飞', '餐': '餐', '餘': '余', '騙': '骗', '體': '体', '魚': '鱼',
    '鮮': '鲜', '黨': '党', '齊': '齐', '齡': '龄'
  });

  function toZhCN(input) {
    if (input === null || input === undefined) return '';
    let s = String(input);
    for (let i = 0; i < PHRASES_ZH_CN.length; i++) {
      const pair = PHRASES_ZH_CN[i];
      if (s.includes(pair[0])) s = s.split(pair[0]).join(pair[1]);
    }
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      out += CHAR_MAP[ch] || ch;
    }
    return out;
  }

  // Full English translations for all 29 plans (keyed by plan.id)
  const PLANS_EN = {
    'gemini-plus': {
      name: 'Google AI Plus',
      badge: 'Best Budget Entry',
      perk: 'Cut to $4.99 in Jun 2026 · Includes 400 GB cloud storage',
      models: 'Gemini 4 Hydrogen + Omni Flash',
      limits: '2x Free quota · 128K Context',
      extras: '400 GB storage + 200 Flow credits',
      bestFor: 'Light users who want higher limits plus cloud storage at the lowest paid price',
      pros: [
        'Lowest-priced paid plan in the market (only US$4.99/mo)',
        'Includes 400 GB Google cloud storage',
        'Includes starter access to Deep Research, Canvas, and video generation'
      ],
      cons: [
        'Does not include flagship Gemini 4 Neon / Carbon',
        '128K context cap (below Pro’s 1M context)'
      ]
    },
    'chatgpt-go': {
      name: 'ChatGPT Go',
      badge: 'Light Entry',
      perk: '60% cheaper than Plus · Upgraded image & file analysis limits',
      models: 'GPT-6 Luna / GPT-5 Thinking Mini',
      limits: 'Higher daily chat & image quotas than Free',
      extras: 'Includes basic Codex experience',
      bestFor: 'Budget users doing daily Q&A with occasional file uploads or image generation',
      pros: [
        'Easy US$8/mo entry into the OpenAI ecosystem',
        'Higher file upload and data analysis limits than Free'
      ],
      cons: [
        'No full flagship model selector (no GPT-6.3 Astra)',
        'No annual billing discount'
      ]
    },
    'x-plus': {
      name: 'X Subscription Plus (Grok)',
      badge: 'Grok Starter',
      perk: 'Official HK price HK$62/mo · Shared Grok Chat / Voice / Imagine / Build / API pool',
      models: 'Grok models only',
      limits: '1x baseline shared AI pool (incl. Grok Build & API)',
      extras: 'X Premium blue check + fewer ads + Creator Tools',
      bestFor: 'Users wanting affordable access to real-time X insights and basic AI coding',
      pros: [
        'Annual discount available (US$80/yr)',
        'Shared quota across Grok chat and Grok Build'
      ],
      cons: [
        'Plus tier covers Grok models only (no Claude / GPT)'
      ]
    },
    'gemini-pro': {
      name: 'Google AI Pro',
      badge: 'Editor’s Pick · Best Value',
      perk: 'Includes 5 TB Google One storage + 1M token context',
      models: 'Gemini 4 Neon + Deep Research',
      limits: '4x Free quota · 1M token context',
      extras: '5 TB storage + 1,000 Flow credits + family sharing',
      bestFor: 'Users reading long PDFs who also want to replace a Google One storage subscription',
      pros: [
        '5 TB Google One storage alone offsets most of the monthly fee',
        '1M token context handles full financial reports and contracts effortlessly',
        'Storage can be shared with family members'
      ],
      cons: [
        'Does not include Developer API credits (billed separately)',
        'Heavy users may still hit dynamic 5-hour caps'
      ]
    },
    'chatgpt-plus': {
      name: 'ChatGPT Plus',
      badge: 'Most Popular',
      perk: 'Full flagship lineup (GPT-6.3 Astra) + Codex',
      models: 'GPT-6.3 Astra / 6.2 Sol / 6 Luna',
      limits: '5-hour rolling window · includes Codex quota',
      extras: 'Deep Research + image generation + Memory',
      bestFor: 'Users wanting the most versatile all-in-one AI assistant ecosystem',
      pros: [
        'Unlocks flagship GPT-6.3 Astra and the full model picker for US$20/mo',
        'Bundles Codex coding and advanced Deep Research',
        'Strongest all-round voice, memory, and multimodal experience'
      ],
      cons: [
        'Monthly billing only (no annual discount)',
        'No API credits included'
      ]
    },
    'claude-pro': {
      name: 'Claude Pro',
      badge: 'Top Pick for Writing & Code',
      perk: 'US$200/yr (~US$17/mo) · Includes Claude Code',
      models: 'Claude Opus 5.6 / Sonnet 5.6',
      limits: '5-hour & weekly caps · Projects',
      extras: 'Claude Code + Research + Duet',
      bestFor: 'Professionals prioritizing natural writing quality and high-accuracy coding',
      pros: [
        'Save 17% on annual billing (US$200/yr, ~US$17/mo)',
        'Includes Claude Code and Projects workspaces',
        'Widely praised for long-form reasoning and code refactoring'
      ],
      cons: [
        'Flagship Fable model requires extra usage credits',
        'No standalone API credits included'
      ]
    },
    'perplexity-pro': {
      name: 'Perplexity Pro',
      badge: 'Real-Time Search Leader',
      perk: 'Clickable inline citations · Student plan only US$10/mo',
      models: 'Multi-model search engine + Deep Research',
      limits: 'Greatly expanded Pro Search & research quotas',
      extras: 'Perplexity Computer credits + file/app generation',
      bestFor: 'Analysts, researchers, journalists, and anyone needing verified source citations',
      pros: [
        'Unmatched real-time search accuracy and citation workflow',
        'US$17/mo billed annually; verified Education Pro is only US$10/mo',
        'Includes Brain memory and automated research tasks'
      ],
      cons: [
        'Not designed primarily for software engineering or long creative fiction'
      ]
    },
    'x-premium': {
      name: 'X Subscription Premium',
      badge: 'Most Popular · 4x Quota',
      perk: 'Official HK price HK$240/mo · 4x Plus quota + Cloud Agents + AI Code Reviews',
      models: 'Grok + Claude / GPT / Gemini support',
      limits: '4x Plus quota · latest Grok + Cloud Agents & Automations',
      extras: 'Code Hosting & AI Code Reviews + Grok Bot + ad-free X',
      bestFor: 'Developers who want both an AI IDE (ex-Cursor) and X/Grok in one bundle',
      pros: [
        'Strong bundle value: SuperGrok + ex-Cursor Pro + X Premium+',
        'Annual billing US$300 (US$25/mo) saves 2 months',
        'Grok Build desktop app supports multi-model switching'
      ],
      cons: [
        'Third-party models (Claude / GPT) inside Grok Build are billed outside standard quota'
      ]
    },
    'gemini-ultra-100': {
      name: 'Google AI Ultra (5x)',
      badge: 'High-Value Heavy Tier',
      perk: '20 TB storage + YouTube Premium + high Veo 3.1 quota',
      models: 'Gemini 4 Carbon (Google flagship)',
      limits: '5x Google AI Pro quota',
      extras: '20 TB Google One + YouTube Premium',
      bestFor: 'Heavy multimodal creators, Veo video users, and power storage needs',
      pros: [
        'Split from $249.99 into a $99.99 entry Ultra tier in May 2026',
        '20 TB storage plus YouTube Premium delivers huge bundled value'
      ],
      cons: [
        'Does not include Gemini Developer API credits'
      ]
    },
    'claude-max': {
      name: 'Claude Max (5x)',
      badge: 'All-Day Claude Code',
      perk: 'Includes US$100/mo Claude Platform API credits',
      models: 'Opus 5.6 + Sonnet 5.6 + Fable (50% cap)',
      limits: '5x Pro 5-hour & weekly quotas',
      extras: 'US$100/mo API credits + peak-hour priority',
      bestFor: 'Engineers running Claude Code for extended daily refactoring sessions',
      pros: [
        'Matches US$100/mo in API credits — near zero-cost upgrade for developers',
        '5x quota dramatically cuts mid-session rate limits'
      ],
      cons: [
        'Monthly only; bundled API credits cannot be used on Claude web/app'
      ]
    },
    'chatgpt-pro-100': {
      name: 'ChatGPT Pro 100',
      badge: 'No 5-Hour Cap',
      perk: 'Includes US$100/mo API credits · Unlocks Pro reasoning mode',
      models: 'Full lineup + GPT-5.6 Sol Pro',
      limits: 'Removes 5-hour rolling cap (weekly shared pool)',
      extras: 'US$100/mo OpenAI API credits',
      bestFor: 'Power ChatGPT + Codex users who dislike 5-hour reset interruptions',
      pros: [
        'Eliminates 5-hour short-window limits for uninterrupted deep work',
        'Includes matching US$100/mo API credits'
      ],
      cons: [
        'Ultrafast mode is reserved for Pro 200 / Pro 500'
      ]
    },
    'claude-ultra': {
      name: 'Claude Ultra (10x)',
      badge: 'No 5-Hour Cap (Verified)',
      perk: 'Includes US$200/mo API credits · 10x Pro weekly quota',
      models: 'Full lineup incl. high Fable 5.2 quota',
      limits: '10x Pro weekly quota · no 5-hour cap',
      extras: 'US$200/mo Claude Platform API credits',
      bestFor: 'Top heavy developers running large Agents and Claude Code around the clock',
      pros: [
        'Removes the 5-hour limit completely for marathon coding sessions',
        'Includes US$200/mo API credits'
      ],
      cons: [
        'HK$1,560/mo is overkill for most casual users'
      ]
    },
    'chatgpt-pro-200': {
      name: 'ChatGPT Pro 200 / 500',
      badge: 'Ultimate Flagship Tier',
      perk: 'Matching API credits ($200/$500) · Ultrafast acceleration',
      models: 'GPT-6.3 Astra + Pro reasoning + Ultrafast',
      limits: 'Ultra-high weekly shared pool (plus $500 tier)',
      extras: 'US$200 (or $500)/mo API credits',
      bestFor: 'AI founders, quant researchers, and extreme Codex automation users',
      pros: [
        'Pro 200 unlocks GPT-6.2 Sol Work Ultrafast; Pro 500 accelerates up to 3 models',
        'Includes matching monthly API credits'
      ],
      cons: [
        'Annual spend reaches US$2,400–$6,000'
      ]
    },
    'perplexity-max': {
      name: 'Perplexity Max',
      badge: 'Multi-Model Verification',
      perk: '10,000 Computer credits/mo + Model Council cross-checking',
      models: 'Model Council (query top models simultaneously)',
      limits: 'Expanded Deep Research, files & automation quotas',
      extras: 'Comet browser Max Assistant + Teammates Agents',
      bestFor: 'Investment research, consultants, and high-trust verification workflows',
      pros: [
        'Model Council compares multiple top models in one click to cut hallucinations',
        'Annual billing US$2,000 (saves US$400)'
      ],
      cons: [
        'Far too expensive for casual daily search'
      ]
    },
    'chatgpt-business': {
      name: 'ChatGPT Business (Standard)',
      badge: 'Top SME Pick',
      perk: 'US$20/seat/mo billed annually (same as Plus) · No training on your data',
      models: 'Full Plus model lineup + Codex',
      limits: '2-seat min · Optional $100 annual Premium seats',
      extras: 'Central billing + shared workspaces + enterprise privacy',
      bestFor: 'SMEs (2+ seats), consulting teams, and firms handling client data',
      pros: [
        'Matches personal Plus pricing annually while adding zero-training guarantees',
        'Unified company invoicing simplifies reimbursement'
      ],
      cons: [
        'Minimum 2 seats required'
      ]
    },
    'claude-team': {
      name: 'Claude Team (Standard)',
      badge: 'Team Collaboration',
      perk: 'US$20/seat/mo annual · Mix with 5x Premium seats',
      models: 'Opus 5.6 / Sonnet 5.6 + Claude Code',
      limits: '1.25x Pro quota · 2–150 seats',
      extras: 'Shared team Projects + admin prepaid extra credits',
      bestFor: 'Engineering teams, law firms, advisors, and shared knowledge teams',
      pros: [
        'Mix Standard ($20 annual) and 5x Premium ($100 annual) seats per employee',
        '25% higher quota than personal Pro plus team knowledge sharing'
      ],
      cons: [
        'Organizations over 150 seats require Enterprise ($20/seat + API usage)'
      ]
    },
    'perplexity-ent': {
      name: 'Perplexity Enterprise Pro',
      badge: 'Enterprise Research',
      perk: 'US$34/seat/mo annual · Enterprise security & internal knowledge search',
      models: 'Full search & Deep Research suite',
      limits: 'High enterprise quota',
      extras: 'SOC 2 compliance + team admin + zero training retention',
      bestFor: 'Teams with strict compliance requirements for internal & external research',
      pros: [
        'Combines live web citations with internal company document search'
      ],
      cons: [
        'Higher per-seat cost than ChatGPT / Claude Business'
      ]
    },
    'm365-copilot-addon': {
      name: 'Microsoft 365 Copilot Business',
      badge: 'Top HK Compliant Pick',
      perk: 'US$21/seat/mo annual (year-end promo US$18) · Compliant GPT & Claude access',
      models: 'GPT-6.2 + Claude integrated into Office',
      limits: 'For SMEs under 300 seats (300+ Enterprise US$30/seat)',
      extras: 'Built into Word / Excel / Outlook / Teams + enterprise privacy',
      bestFor: 'HK SMEs and financial/regulated firms needing compliant top models inside Office',
      pros: [
        'Fully supported officially in HK with commercial data protection',
        'Mainstream VPN-free, compliant path for HK teams to use GPT & Claude daily',
        'Year-end 2026 annual promo drops to US$18/seat/mo (~HK$140)'
      ],
      cons: [
        'Can be bought standalone, but Work IQ grounding in Outlook/Teams/SharePoint still requires M365 licenses',
        'Advanced Agents (Cowork / Autopilot) billed separately by usage'
      ]
    },
    'm365-copilot-bundle': {
      name: 'M365 Business Standard + Copilot Bundle',
      badge: 'SME Saves 45%',
      perk: 'New Jul 2026 bundle: Office suite + Copilot in one price (was $42.50 separate)',
      models: 'Full commercial Microsoft 365 Copilot',
      limits: 'Annual contract · Business Premium bundle also available (US$32/seat)',
      extras: 'Desktop Office suite + 1 TB OneDrive + Teams + Copilot',
      bestFor: 'HK SMEs buying or renewing Microsoft 365 seats',
      pros: [
        'Up to 45% cheaper than buying Business Standard ($12.50) + Copilot ($30) separately',
        'Direct HK access with unified billing and admin controls'
      ],
      cons: [
        'Capped at 300 seats with annual commitment'
      ]
    },
    'deepseek-free': {
      name: 'DeepSeek Web / App (Free)',
      badge: 'Best Free AI',
      perk: 'US$0 unlimited DeepSeek V4 · Excellent Cantonese support',
      models: 'DeepSeek V4 (MoE reasoning & coding)',
      limits: 'Free daily chat · Developer API billed ultra-low',
      extras: 'Open weights for self-hosting + API from $0.15/$0.60 off-peak per 1M',
      bestFor: 'Zero-budget users, Cantonese Q&A, coding help, and cost-focused devs',
      pros: [
        'Completely free and VPN-free in HK (top-2 HK AI traffic)',
        'Natural Cantonese & Traditional Chinese plus top coding/math reasoning'
      ],
      cons: [
        'Free cloud version stores data in Mainland China and may train on inputs — avoid confidential data'
      ]
    },
    'kimi-plus': {
      name: 'Kimi Plus (Moonshot AI)',
      badge: 'Long-Context Value',
      perk: 'From US$15/mo for 1M token context + Kimi Code',
      models: 'Kimi K3.1 Pro (1M context open-weight flagship)',
      limits: 'Higher than Free · Pro ($31) & Max ($79) tiers available',
      extras: 'Kimi Work + Kimi Code + USD international billing (kimi.ai)',
      bestFor: 'Reading massive Chinese/English PDFs & reports while coding',
      pros: [
        '25% cheaper than US$20 Western plans, VPN-free in Hong Kong',
        'Native 1M token context with deep thinking always available'
      ],
      cons: [
        'Heavy Kimi Code users need Pro ($31) or Max ($79)'
      ]
    },
    'kimi-pro': {
      name: 'Kimi Pro / Max (Moonshot AI)',
      badge: 'Heavy Long-Doc & Code',
      perk: 'Pro US$31/mo · Max US$79/mo (top tier $159)',
      models: 'Kimi K3.1 Pro + fast variants',
      limits: 'Significantly higher Kimi Work & Kimi Code quotas',
      extras: '1M context project analysis + zero-data-retention API option',
      bestFor: 'Heavy Kimi Code developers and long-document research power users',
      pros: [
        'Stable VPN-free access in HK with USD card billing',
        'Lower entry point than US$100–$200 Western heavy tiers'
      ],
      cons: [
        'No annual discount; billed monthly'
      ]
    },
    'qwen-free': {
      name: 'Qwen (Free Web + Cloud API)',
      badge: 'Alibaba Cloud HK Node',
      perk: 'Free web app (US$0) · Alibaba Cloud Model Studio HK node pay-as-you-go',
      models: 'Qwen4-Max / Qwen3.8-Flash (1M Context)',
      limits: 'Free daily web chat · New API users get 1M free tokens per model',
      extras: 'Multi-region deployment (HK/SG) + 50% Batch discount',
      bestFor: 'Free frontier Chinese AI or devs/SMEs needing low-latency HK/SG APIs',
      pros: [
        'Free web version with VPN-free HK access',
        'Qwen4-Max API is only $1.50/$4.50 with flat 1M pricing — far below Western flagships'
      ],
      cons: [
        'Consumer app is free-focused; advanced automation requires Alibaba Cloud API setup'
      ]
    },
    'workbuddy-pro': {
      name: 'WorkBuddy Pro (Tencent Agent)',
      badge: 'Multi-Model Agent',
      perk: 'US$8/mo annual (new users $7 first mo) · Built-in GPT/Gemini/Grok',
      models: 'Multi-model routing (GPT / Gemini / Grok & more)',
      limits: '2,000 Credits/mo + 50 daily check-in + 15 scheduled tasks',
      extras: 'Unlimited real-time code completion + WeChat/WeCom & 8 chat integrations',
      bestFor: 'Users wanting multi-model access and desktop task automation on a budget',
      pros: [
        'VPN-free in HK via workbuddy.ai from US$8/mo billed annually',
        'Unlocks GPT/Gemini/Grok plus unlimited code completion, shared with CodeBuddy'
      ],
      cons: [
        'Per-task credit consumption table is not publicly detailed'
      ]
    },
    'workbuddy-pro-plus': {
      name: 'WorkBuddy Pro+ / Ultra',
      badge: 'Office Automation Core',
      perk: 'Pro+ US$20/mo annual (5,500 credits) · Ultra US$80/mo (25,000 credits)',
      models: 'All models + early access to new models on Ultra',
      limits: '5,500 credits/mo + 100 daily check-in + 30 scheduled tasks',
      extras: '50%–60% cheaper than monthly · Team tier US$40/seat/mo',
      bestFor: 'Power users automating reports, Excel workflows, and multi-model tasks daily',
      pros: [
        'Saves up to 60% annually vs monthly plus 100–200 daily bonus credits',
        'One subscription replaces multiple overseas model accounts'
      ],
      cons: [
        'Unused monthly base & bonus credits expire at cycle end'
      ]
    },
    'doubao-pro': {
      name: 'Doubao Pro (ByteDance)',
      badge: 'Popular Chinese Multimodal',
      perk: '¥69/mo (~HK$76) · Free tier available · Traditional Chinese & voice',
      models: 'Seed 2.1 Turbo / Seed 2.0 Lite / UI-TARS',
      limits: 'Higher Seed 2.1 chat, image, video (Seedance) & voice quotas',
      extras: 'AI coding & short-video/copy creation · Alipay billing',
      bestFor: 'HK e-commerce, Xiaohongshu/GBA content creators, and voice-first users',
      pros: [
        'VPN-free in HK (top-3 HK traffic) with very natural Chinese copy and voice',
        'Under HK$80/mo; annual billing saves 17% (~HK$63/mo)'
      ],
      cons: [
        'Mainland-focused RMB/Alipay billing; data stored in Mainland China'
      ]
    },
    'perplexity-edu': {
      name: 'Perplexity Education Pro (Student / Educator)',
      badge: '50% Student Discount',
      perk: 'Verified students/teachers US$10/mo (HK$78) · Includes Learn Mode quizzes',
      models: 'Multi-model search + Deep Research + Learn Mode',
      limits: 'Pro-tier real-time cited search & academic paper lookup',
      extras: 'Interactive Learn Mode tutoring/quizzes + clickable thesis citations',
      bestFor: 'University, secondary & grad students doing citations, papers, and exam prep',
      pros: [
        'Half the price of standard Perplexity Pro (US$10/mo), VPN-free in HK',
        'Learn Mode generates practice quizzes straight from your notes',
        'Every answer carries clickable sources, cutting hallucination risk'
      ],
      cons: [
        'Requires academic email (e.g. .edu.hk) or student verification'
      ]
    },
    'x-super': {
      name: 'X Subscription Super (Grok 15x)',
      badge: '15x Heavy Quota',
      perk: 'US$100/mo (~HK$784) · Annual US$1,000 (~17% off) · 15x Plus quota',
      models: 'Full Grok lineup + Cloud Agents + Grok Build / API',
      limits: '15x Plus quota · Peak-hour priority',
      extras: 'Save 2 months on annual billing (US$1,000/yr) + faster generation & early access',
      bestFor: 'Heavy Grok Build coders, Cloud Agent automation, and high-frequency researchers',
      pros: [
        'VPN-free in HK with 15x Plus shared quota pool and peak-hour priority',
        'Annual plan at US$1,000/yr (~US$83.33/mo) saves ~17% vs monthly'
      ],
      cons: [
        'High monthly price (US$100/mo), suited to heavy Grok Build & Agent users',
        'Third-party models inside Grok Build are excluded'
      ]
    },
    'x-ultra': {
      name: 'X Subscription Ultra (Grok 50x)',
      badge: '50x Flagship Quota',
      perk: 'US$200/mo (~HK$1,568) · Annual US$2,000 (~17% off) · 50x Plus quota',
      models: 'Strongest Grok Chat + earliest access to all new releases',
      limits: '50x Plus quota · Fastest response & generation speeds',
      extras: 'Save 2 months on annual billing (US$2,000/yr) + top priority & ad-free experience',
      bestFor: 'Extreme developers, AI automation teams, and users needing 50x capacity',
      pros: [
        'Massive 50x Plus quota with earliest model access, VPN-free in HK',
        'Annual plan at US$2,000/yr (~US$166.67/mo) saves ~17% vs monthly'
      ],
      cons: [
        'Premium US$200/mo (~HK$1,568/mo) tier aimed at extreme power users',
        'Third-party models inside Grok Build are excluded'
      ]
    }
  };

  // Full English translations for all 17 API models (keyed by model.model)
  const API_MODELS_EN = {
    'DeepSeek V4 / V4.1 Flash': { hkNote: 'VPN-free in HK', tier: 'Best Value', note: 'Off-peak $0.15/$0.60 (peak $0.30/$1.20); up to 98% cache-hit discount' },
    'Qwen3.8-Flash': { hkNote: 'VPN-free in HK (Alibaba Cloud HK/SG)', tier: 'Fast & Light', note: 'Flat 1M context pricing with HK & Singapore nodes' },
    'Doubao Seed 2.0 Lite': { hkNote: 'Available in HK (BytePlus / Volcano)', tier: 'Fast & Light', note: 'Official BytePlus USD rate (≤128K; >128K $0.50/$4.00); Seed 2.0 Mini from $0.10/$0.40' },
    'Kimi K3.2 Flash': { hkNote: 'VPN-free in HK (api.moonshot.ai)', tier: 'Fast Multimodal', note: 'New Dec 2026: 1M context with native image & video input; cache hits down to $0.006/M (98% off)' },
    'GPT-6 Luna': { hkNote: 'Blocked in HK (Azure OpenAI req.)', tier: 'Fast & Light', note: 'Built for high-concurrency triage, summaries & live chat' },
    'Gemini 2.5 Flash-Lite': { hkNote: 'AI Studio blocked (Vertex AI req.)', tier: 'Fast & Light', note: 'Ultra-low-cost batching; 50% off via Batch API' },
    'Doubao Seed 2.0 Pro / Code': { hkNote: 'Available in HK (BytePlus / Volcano)', tier: 'All-Rounder', note: 'Official BytePlus USD rate (≤128K; >128K $1.00/$6.00); 50% off Batch / Flex' },
    'Gemini 3.8 Flash': { hkNote: 'AI Studio blocked (Vertex AI req.)', tier: 'Mid-High Workhorse', note: 'Year-end 2026 promo rate (resets to $1.50/$7.50 in 2027)' },
    'Gemini Transcribe 1': { hkNote: 'AI Studio blocked (Vertex AI req.)', tier: 'Audio Transcription', note: 'New Dec 2026 audio-to-text API ($1.25 audio in / $7.50 text out; ~37% cheaper than 3.5)' },
    'Kimi K2.7 Code': { hkNote: 'VPN-free in HK (api.moonshot.ai)', tier: 'Coding Specialist', note: '256K context coding endpoint (closed to new signups; retiring late Dec 2026 — migrate to K3.2 Flash / K3.1 Pro)' },
    'Qwen4-Max': { hkNote: 'VPN-free in HK (Alibaba Cloud HK/SG)', tier: 'Flagship Workhorse', note: 'Flat 1M context pricing; cache hits down to $0.075/M' },
    'Kimi K3.1 Pro': { hkNote: 'VPN-free in HK (api.moonshot.ai)', tier: 'Open-Weight Flagship', note: '1M context deep-thinking flagship, billed in USD' },
    'GPT-6.2 / 6.1 Sol': { hkNote: 'Blocked in HK (Azure OpenAI req.)', tier: 'All-Rounder', note: 'Balanced cost/performance; cached input from $0.10/M' },
    'Claude Sonnet 5.6': { hkNote: 'Blocked in HK (strictly enforced)', tier: 'Coding Workhorse', note: 'Go-to coding & Agent model; 95% prompt caching read discount ($0.10/M)' },
    'Gemini 3.1 Pro': { hkNote: 'AI Studio blocked (Vertex AI req.)', tier: 'Long-Context Core', note: '≤200K context rate (>200K billed at $4/$18)' },
    'Claude Opus 5.6': { hkNote: 'Blocked in HK (strictly enforced)', tier: 'Deep Reasoning', note: 'Released Dec 21, 2026 for complex architecture & deep reasoning; cache reads down to $0.20/M (95% off)' },
    'Gemini 4 Carbon': { hkNote: 'AI Studio blocked (Vertex AI req.)', tier: 'Flagship Model', note: 'Google’s strongest API (replaces retired Argon)' },
    'GPT-6.3 Astra': { hkNote: 'Blocked in HK (Azure OpenAI req.)', tier: 'Top Flagship', note: 'OpenAI’s latest Dec 2026 flagship model' },
    'Claude Fable 5.2': { hkNote: 'Blocked in HK (strictly enforced)', tier: 'Top Flagship', note: 'Anthropic top flagship; cut from $10/$50 in Nov 2026; cache reads down to $0.20/M' }
  };

  // Full English translations for all 6 active promos (keyed by promo.id)
  const PROMOS_EN = {
    'promo-m365-2026': { tag: 'Year-End Deal', title: 'Microsoft 365 Copilot Business annual promo US$18/seat (reg. $21)', expires: '2026-12-31' },
    'promo-gemini-flash-2026': { tag: '50% Off API', title: 'Gemini 3.8 Flash API $0.75/$3.75 (adjusts to $1.50/$7.50 in 2027)', expires: '2026-12-31' },
    'promo-gemini-live-2026': { tag: '50% Off Live API', title: 'Google Gemini Live API / ER 2.0 year-end 50% off at $1.00/$5.00 (resets to $2.00/$10.00 in 2027)', expires: '2026-12-31' },
    'promo-openai-skydive-2027': { tag: 'Free Holiday Trial', title: 'ChatGPT Plus / Business free Skydive desktop agent trial (60 min/wk through Jan 2 PT)', expires: '2027-01-02' },
    'promo-claude-holiday-2x-2027': { tag: '2x Holiday Usage', title: 'Claude Pro/Max/Team Holiday 2x usage limit (50% meter burn for pre-12/21 accounts through Jan 3 PT)', expires: '2027-01-03' },
    'promo-openai-ultrafast-2027': { tag: 'Ultrafast Deal', title: 'OpenAI GPT-6.2 Astra Ultrafast promo 3x multiplier through Feb 28, 2027 (6x from Mar 1)', expires: '2027-02-28' },
    'promo-byteplus-seedance-2027': { tag: '20% Off Video API', title: 'BytePlus Dreamina-Seedance-2.6-flash: 20% off all resolutions (Indiv. Jan 14 / Ent. Jan 31)', expires: '2027-01-31' },
    'promo-workbuddy-first': { tag: 'New User Deal', title: 'WorkBuddy Pro first month US$7 (reg. $10; annual from $8/mo)', expires: 'Limited Time' },
    'promo-perplexity-edu': { tag: '50% Student Off', title: 'Perplexity Education Pro: 50% off at US$10/mo for students & educators', expires: 'Ongoing' }
  };

  // English translations for seeded changelog items (keyed by event_key)
  const CHANGELOG_EN = {
    'seed:grok-super-ultra-2026-12': {
      category_label: '30% Off Promo',
      title: 'X Subscription Super / Ultra 30% & 20% Off (First 3 Mos)',
      summary: 'Start 2027 deal: Super HK$546/mo (reg. HK$780), Ultra HK$1,240/mo (reg. HK$1,550)',
      expires: '2026-12-31'
    },
    'seed:m365-copilot-2026-12': {
      category_label: 'Year-End Cut',
      title: 'Microsoft 365 Copilot Business Annual Promo',
      summary: 'Annual rate lowered from US$21 to US$18/seat/mo (~HK$140)',
      expires: '2026-12-31'
    },
    'seed:gemini-38-flash-2026-12': {
      category_label: '50% Off API',
      title: 'Gemini 3.8 Flash API Year-End Half-Price Deal',
      summary: 'Input US$0.75 / Output US$3.75 per 1M (resets to $1.50/$7.50 in 2027)',
      expires: '2026-12-31'
    },
    'seed:claude-fable-52-2026-11': {
      category_label: 'API Price Cut',
      title: 'Claude Fable 5.2 API Reduced by 20%',
      summary: 'Input US$10 → US$8/1M · Output US$50 → US$40/1M',
      expires: ''
    },
    'seed:google-ai-plus-2026-06': {
      category_label: 'Plan Price Cut',
      title: 'Google AI Plus Drops to Market-Lowest Entry Tier',
      summary: 'Cut to US$4.99/mo (HK$39), including 400 GB cloud storage',
      expires: ''
    }
  };

  const UI = {
    'zh-HK': {
      htmlLang: 'zh-HK',
      docTitle: 'AITokenMet 香港 AI 月費及 Token 格價網 (2026)｜ChatGPT、Claude、Gemini、Copilot 比較',
      metaDesc: '香港首個 AI 模型月費及 API Token 格價比較平台。即時對比 ChatGPT、Claude、Google Gemini、Microsoft 365 Copilot、Perplexity、Grok、DeepSeek、Kimi、Qwen、WorkBuddy 及豆包月費，標記香港免 VPN 可用性，附 30 秒智能用途配對及 API 慳錢計算機。',
      brandSub: '香港 AI 模型月費及 Token 格價平台',
      tabPlans: '月費計劃比較',
      tabCalc: '月費 vs API 計算機',
      tabApi: 'API Token 價目表',
      tabAgents: 'AI Agent',
      btnAlertsNav: '🔔 優惠即時通知',
      currHkd: 'HK$ 港幣',
      currUsd: 'US$ 美元',
      billMonthly: '月繳',
      billAnnual: '年繳',
      heroUpdated: (date, fx) => '最後核實日期：' + date + ' · 匯率 1 USD ≈ HK$' + fx.toFixed(2),
      heroH1: '一頁比較各大 AI 模型月費與 Token 成本',
      heroSub: '專為香港用戶設計的一站式 AI 格價體驗，全面覆蓋 ChatGPT、Claude、Google Gemini、Microsoft 365 Copilot、Perplexity、Grok、DeepSeek、Kimi、Qwen (通義千問)、WorkBuddy 及豆包。一眼睇清香港能否免 VPN 直連、邊款月費最抵，或轉用 API 按量付費更慳錢。',
      statCheapestLabel: '最平付費入門月費',
      statCheapestSub: 'Google AI Plus (US$4.99 · 香港可用)',
      statStdLabel: '主流全能月費黃金檔',
      statStdSub: 'Google AI Pro · Perplexity · ChatGPT · Claude',
      statApiLabel: '最高性價比香港可用 API',
      statApiSub: 'DeepSeek V4 Flash · Qwen3.8-Flash',
      statEduLabel: '學生半價專享',
      statEduSub: 'Perplexity Education Pro (US$10)',
      perMonth: ' / 月',
      perMonthShort: ' /月',
      perSeatMonth: ' /人/月',
      disclosureText: '透明披露：AITokenMet 獨立整理最新 AI 定價與香港地區支援狀態；部分方案連結可能包含合作夥伴推廣分潤，絕不影響你的訂閱價格或本網評分客觀性。',
      disclosureLink: '查看聯盟披露聲明 →',
      tickerTitle: '最新 AI 月費及 Token 限時優惠快訊',
      tickerTgBtn: '✈️ 加入 Telegram 優惠頻道',
      tickerAlertBtn: '🔔 訂閱減價 / 促銷即時通知',
      promoExpiry: exp => '期限：' + exp,
      promoWatchBtn: prov => '🔔 追蹤 ' + prov + ' 後續減價通知 →',
      advisorH2: '🎯 30 秒智能配對：揀選你的用途，即刻話你知邊款 AI 最抵用',
      advisorSub: '點選以下用途、預算與香港地區要求，AITokenMet 會即時為你篩選出最合適的 3 個方案及推薦理由。',
      btnResetAdvisor: '重設條件',
      advStep1: '1. 你的主要用途（可多選）：',
      advStep2: '2. 每月預算：',
      advStep3: '3. 香港連線與私隱偏好：',
      usecases: {
        office: '日常文書 / 翻譯 / 寫電郵',
        student: '學生溫書 / 寫論文 / 功課',
        coding: '寫程式 / AI Coding',
        research: '搜尋資料 / 讀長財報 PDF',
        m365: 'Office 整合 (Word/Excel/Teams)',
        creative: '多模態生圖 / 影片 / 社交文案',
        team: '公司 / 團隊多人使用'
      },
      usecaseShort: {
        office: '日常文書／翻譯',
        student: '學生溫書／寫論文',
        coding: '寫程式／AI Coding',
        research: '搜尋／讀長文件',
        m365: 'Office 辦公整合',
        creative: '多模態生圖／文案',
        team: '團隊／公司合規'
      },
      budgets: {
        free: '免費 ($0)',
        low: '平價 (<HK$90)',
        mid: '主流 (HK$120–240)',
        high: '不限 / 重度高用量'
      },
      regionHk: '必須香港免 VPN 直連',
      regionAll: '不介意 VPN / 海外帳戶',
      strictPrivacy: '排除數據存於內地服務（公司機密合規）',
      recSummary: ucNames => '根據你的條件（' + ucNames + '），為你推薦以下方案：',
      recEmpty: '目前條件組合較嚴格（例如「免費」同時「排除內地數據」），建議將預算放寬至「平價 (<HK$90)」以查看 Google AI Plus (HK$39/月) 或 WorkBuddy Pro。',
      btnCompareTop3: '一鍵將這 3 個方案並列比較',
      ranks: ['🥇 最佳首選', '🥈 進階 / 性價比之選', '🥉 備選方案'],
      recReason: (ucText, extra, hkTail) => ucText + extra + hkTail,
      recReasonMatched: list => '切合「' + list + '」需求。',
      recReasonBalanced: '綜合表現均衡。',
      recReasonHkWarn: '（注意：香港需海外帳戶／VPN，有封號風險）',
      recInCompare: '✓ 已在比較列',
      recAddCompare: '+ 加入比較',
      recGoPromo: '前往優惠 →',
      recFilterProv: prov => '睇 ' + prov + ' 全線',
      tips: {
        student: '🎓 學生慳錢貼士：用學校電郵 (.edu.hk) 認證可享 Perplexity Education Pro 半價（US$10/月，包 Learn Mode 及論文引用）；零預算則可免費配搭 DeepSeek + Qwen 網頁版！',
        team: '🏢 企業採購貼士：5 人以上香港公司購買 Microsoft 365 Copilot 或雲端 AI 授權，可免費預約香港合作夥伴提供合規報價及試用。',
        low: '💡 慳錢貼士：如果你每日發問少於 20 次，用香港免 VPN 的 Qwen3.8-Flash / DeepSeek V4 Flash API 按量計費，每月可能只需幾蚊港幣！',
        coding: '💡 開發者貼士：寫 Code 消耗大量 Input Tokens，建議善用「月費 vs API 計算機」測試 Prompt Caching（可慳 80%–98% 輸入費用）。',
        default: '💡 唔確定買月費定用 API 按量更抵？即刻試用「月費 vs API 計算機」，30 秒幫你計出每月實際 Token 開支。'
      },
      tipBtnB2b: '免費索取企業報價 →',
      tipBtnCalc: '打開 API 計算機 →',
      categories: {
        all: '全部方案',
        free: '免費 ($0)',
        student: '學生 / 溫書',
        budget: '平價入門 (<US$15)',
        standard: '主流主力 (US$15-35)',
        power: '重度/無上限 (US$75+)',
        coding: '寫 Code / 開發者',
        research: '搜尋 / 深度研究',
        team: '團隊 / 商業版'
      },
      hkLabel: '香港地區',
      hkAll: '全部',
      hkYes: '香港免 VPN 可用',
      hkNo: '香港無法直連（紅標）',
      provLabel: '供應商',
      provAll: '全部',
      searchPlaceholder: '搜尋模型、功能或著數 (如 5TB)...',
      sorts: {
        featured: '編輯推薦排序',
        'price-asc': '月費：由低至高',
        'price-desc': '月費：由高至低',
        'rating-desc': '綜合評分：由高至低'
      },
      resultsCount: n => '顯示 ' + n + ' 個 AI 訂閱方案',
      resultsLegendHtml: '<span style="color:#DC2626;font-weight:700;">■ 紅色標記</span>＝官方不支援香港直連（VPN 有封號風險）｜勾選最多 <strong>3 個方案</strong> 可並列比較',
      plansEmpty: '找不到符合條件的方案，請嘗試放寬篩選條件或清除搜尋關鍵字。',
      ratingLabel: '綜合評分',
      bestForPrefix: '適合：',
      metricModels: '主力模型',
      metricLimits: '使用額度 / 上限',
      metricExtras: '額外著數 / 配套',
      annualSavedNote: pct => '年繳折實價（慳約 ' + pct + '%）',
      annualHintNote: val => '轉年繳低至 ' + val + '/月',
      monthlyOnlyNote: '僅提供月繳（無年繳折扣）',
      btnAffiliateDefault: '前往申請 / 領取優惠 →',
      btnQuote: '索取企業報價 →',
      btnCollapseDetails: '收起優缺點評測 ▲',
      btnExpandDetails: '查看優缺點詳情 ▼',
      btnInCompare: '✓ 已加入比較',
      btnAddCompare: '+ 加入並列比較',
      btnWatching: '✓ 已訂閱優惠通知',
      btnWatch: '🔔 有優惠通知我',
      prosHeading: '主要優點',
      consHeading: '留意事項 / 限制',
      hkVoteLabel: '香港實測回報：',
      voteDirectOk: '🟢 免 VPN 正常',
      voteVpnNeeded: '🔴 需 VPN / 受阻',
      voteCardOk: '💳 香港卡可扣款',
      voteSubmitting: '提交中...',
      voteAlready: '今日已回報過此項目',
      voteThanks: '✓ 感謝香港實測回報！',
      voteFail: '暫時未能提交，請稍後再試',
      voteNetErr: '網絡連線異常，請稍後再試',
      changelogH2: '📈 近期 AI 減價與優惠變動紀錄',
      changelogSub: '系統每日自動比對最新價格快照，記錄減價、API 降價及限時促銷動向。',
      changelogBtn: '🔔 收到新變動通知我',
      changelogEmpty: '暫時未有新的變動紀錄。',
      changelogExpiry: exp => '截止：' + exp,
      b2bH3: '🏢 香港公司／中小企 AI 採購及合規部署？',
      b2bSub: '幫團隊揀選 Microsoft 365 Copilot、Google Workspace Gemini 或香港合規雲端 API（Azure OpenAI / Vertex AI / 阿里雲香港），免費索取多間香港授權代理報價及數據私隱評估。',
      b2bBtn: '免費索取企業報價 →',
      calcH2: 'AI 用量估算器',
      calcSub: '拖動滑桿模擬你的日常 AI 用量，即時計算改用 API 按量計費是否比月費訂閱更慳錢。',
      presets: {
        'preset-light': '輕度文書用戶',
        'preset-daily': '每日職場主力',
        'preset-coder': '全職寫 Code',
        'preset-heavy': '重度 Agent / 研究'
      },
      sliderReqsLabel: '每日發問 / 任務次數',
      sliderReqsVal: v => v + ' 次 / 日',
      sliderReqsHint: v => '按每月 30 日計算（約 ' + (v * 30).toLocaleString() + ' 次 / 月）',
      sliderInputLabel: '每次平均輸入 (Input Tokens)',
      sliderOutputLabel: '每次平均回覆 (Output Tokens)',
      sliderCacheLabel: 'Prompt Caching 命中率',
      sliderCacheHint: '重複系統指令或長文件快取可慳 80%–98% Input 費用',
      tokHint: (zh, en) => '約 ' + zh.toLocaleString() + ' 中文字 / ' + en.toLocaleString() + ' 英文字',
      verdictTag: 'AITokenMet 精明慳錢結論',
      verdictApiTitle: save => '用 API 按量付費更抵！每月可慳約 ' + save,
      verdictApiSub: (mid, cheapName, cheapCost) => '按你目前用量，主力模型 API 每月僅需約 ' + mid + '，低於主流 US$20 月費；香港免 VPN 直連的 ' + cheapName + ' 更低至 ' + cheapCost + '/月。',
      verdictSubTitle: '直接買 US$20 主流月費最划算！',
      verdictSubSub: (mid, flag, ref) => '你的用量若全用主力模型 API 每月需約 ' + mid + '（旗艦模型高達 ' + flag + '），香港用戶直接訂閱免 VPN 的 Google AI Pro / Perplexity Pro (' + ref + '/月) 更慳錢省心。',
      verdictHeavyTitle: '屬於重度用戶！建議 US$100 重度月費或混搭 DeepSeek / Qwen API',
      verdictHeavySub: (mid, cheapName, cheapCost) => '按量調用主力 API 每月已達 ' + mid + '，香港用戶可考慮 Google AI Ultra (5x) 或將高量任務分流至香港免 VPN 的 ' + cheapName + ' (' + cheapCost + '/月)。',
      sumInputLabel: '每月總輸入',
      sumOutputLabel: '每月總輸出',
      sumSubRefLabel: '對標主流月費 ($20)',
      calcBarsH2Html: '各模型每月預估 API 費用 vs 月費 <span style="font-size:12px;color:#DC2626;font-weight:700;">（紅底＝官方 API 不支援香港直連）</span>',
      apiH2: '2026年12月各大 AI 模型 API Token 價目表',
      apiSubHtml: '所有價格以每 100 萬 (1M) Tokens 計算。實際帳單可透過 Prompt Caching（快取折扣）及 Batch API（50% 折扣）大幅降低。<strong style="color:#DC2626;">紅色列代表官方 Developer API 不支援香港直接存取</strong>（香港企業可改經 Azure OpenAI 或 Google Cloud Vertex AI）。',
      apiHeaders: ['供應商', '模型名稱', '香港狀態 / 推薦合規渠道', '延遲 / 速度', 'Input (每 1M)', 'Output (每 1M)', 'Cached / Batch', '發票 / 特色', '開通 API / 買 Token'],
      apiTracked: '✓ 已追蹤',
      apiTrack: '🔔',
      btnOpenApi: '開通 API / 買 Token →',
      btnPartnerApi: '經合作渠道領取額度 →',
      btnCalcBuyApi: '立即開通此 API →',
      btnCalcBuyShort: '開通 →',
      channelsH2: '香港合規「模型 × 購買渠道」比較（可買 Token 替代直連）',
      channelsSub: 'OpenAI、Anthropic 及 Google AI Studio 官方直連不支援香港？直接透過以下合規雲端或高速推理平台開通 API、取得發票或領取試用額度。',
      channelHeaders: ['合規購買渠道', '涵蓋主力模型', '香港存取狀態', '結算 / 發票支援', '參考延遲', '最適合', '立即開通'],
      heroCtaAgents: '🤖 AI Agent 比較 →',
      agentsH2: '2026 香港 AI Agent 平台比較（12 款主流代理工具）',
      agentsSub: '涵蓋通用自主 Agent（Manus）、編程 Agent（Claude Code、Codex、Cursor、Devin）、自動化編排（n8n、Zapier、Dify、Coze）及企業合規平台（Copilot Studio、BytePlus、Runpod）。',
      agentsSubpageLink: 'AI Agent 獨立專頁 ↗',
      agentCatPills: { all: '全部類型', general: '通用自主', coding: '編程 Agent', workflow: '流程自動化', enterprise: '企業合規' },
      agentHkPills: { all: '全部地區', hk: '✓ 僅限香港免 VPN', selfhost: '🛠 支援自架' },
      agentHeaders: ['類型', '平台名稱', '香港可用性', '參考起始月費', '免費層 / 計費單位', '資料私隱與合規', '最適合場景', '官方連結'],
      agentSelfHostTag: '可自架',
      agentBtnOfficial: '官方了解 →',
      agentBtnPartner: '合作優惠 →',
      agentsEmpty: '沒有符合條件的 AI Agent 平台。',
      agentTips: [
        { title: '🤖 自主任務入門', text: '想免 VPN 快速完成研究與報告整理，可由 Manus AI 免費 Credits 起步。' },
        { title: '💻 編程 Agent 提醒', text: 'Cursor / Devin 支援香港使用；Claude Code 及 Codex 官方地區受限，企業建議走 AWS Bedrock / Azure OpenAI。' },
        { title: '🏢 PDPO 合規自架', text: 'n8n 與 Dify 支援香港伺服器開源自架，配合阿里雲香港或 Azure API 可掌控資料落地。' }
      ],
      heroCtaToken: '⚡ 立即買 Token / 開通 API →',
      footerSecurity: '企業合規與安全聲明',
      cmpSelected: n => '已選比較 (' + n + '/3)：',
      cmpShare: '🔗 複製比較連結',
      cmpModalShare: '🔗 複製分享連結',
      cmpCopied: '✓ 已複製分享連結！',
      cmpClear: '清除',
      cmpOpen: '立即並列比較',
      cmpModalTitle: '方案並列詳細比較',
      cmpItemCol: '比較項目',
      cmpRows: ['香港可用性', '供應商', '折實月費', '年繳方案', '編輯標籤', '綜合評分', '主力模型', '使用額度與限制', '附贈著數 / API Credits', '最適合人群'],
      cmpNoAnnual: '不設年繳折扣',
      b2bModalTitle: '免費索取香港企業 AI 採購及合規報價',
      b2bCompanyLabel: '公司名稱 *',
      b2bCompanyPh: '例如：ABC Limited',
      b2bContactLabel: '聯絡人姓名 *',
      b2bContactPh: '陳大文',
      b2bEmailLabel: '公司電郵 *',
      b2bSeatsLabel: '預計使用人數',
      b2bSeatOpts: { '2-10': '2 – 10 人', '11-50': '11 – 50 人', '51-300': '51 – 300 人', '300+': '300 人以上' },
      b2bInterestLabel: '感興趣方案 / 需求',
      b2bInterestPh: '例如：Microsoft 365 Copilot / Azure OpenAI / 阿里雲 Qwen',
      b2bNotesLabel: '補充備註（可選）',
      b2bNotesPh: '例如：重視 SFC/PDPO 合規、現用 Google Workspace 或 Office 365...',
      b2bSubmit: '提交免費評估請求',
      b2bSuccess: (company, email) => '✓ 已收到「' + company + '」的企業 AI 採購查詢！我們將於 1 個工作天內電郵至 ' + email + ' 提供香港合規報價建議。',
      alertModalTitle: '🔔 設定 AI 月費及 Token 優惠即時通知',
      alertIntro: '一旦你追蹤的 AI 模型推出限時減價、API Token 降價、送免費 Credits 或開放香港免 VPN 直連，我們會第一時間通知你。',
      alertStep1: '1. 選擇想追蹤的 AI 平台 / Token（可多選）：',
      alertStep2: '2. 想接收哪些通知類型？（可多選）',
      alertStep3: '3. 接收電郵 *',
      alertChannelLabel: '偏好即時渠道（可選）',
      alertChannelOpts: {
        email: '電郵即時通知（按個人偏好分眾推送）',
        'email+tg': '電郵 + Telegram 優惠頻道'
      },
      alertTargetLabel: '指定目標模型或心水價位（可選）',
      alertTargetPh: '例如：Claude Sonnet API 降價 / Google AI Pro 年繳優惠',
      alertSubmit: '立即開啟免費優惠通知',
      alertTgLink: '✈️ 同時加入 AITokenMet Telegram 優惠頻道',
      alertSuccess: (email, provs) => '✓ 已成功為 ' + email + ' 開啟優惠通知！追蹤範圍：' + provs + '。一旦偵測到限時減價、API 降價或新優惠碼，我們會馬上通知你。',
      alertChipProviders: { '全部平台': '全部平台', 'OpenAI': 'OpenAI / ChatGPT', 'Anthropic': 'Anthropic / Claude', 'Google': 'Google Gemini', 'Microsoft': 'Microsoft 365 Copilot', 'DeepSeek': 'DeepSeek', 'Kimi': 'Kimi', 'Qwen': 'Qwen 通義千問', 'WorkBuddy': 'WorkBuddy', 'Perplexity': 'Perplexity', 'xAI / X': 'xAI / Grok', '豆包': '豆包' },
      alertChipTypes: {
        '月費限時減價 / 首月優惠': '月費限時減價 / 首月優惠',
        'API Token 降價 / 免費額度': 'API Token 降價 / 免費額度',
        '學生 / 企業獨家優惠碼': '學生 / 企業獨家優惠碼',
        '香港開放免 VPN 直連消息': '香港開放免 VPN 直連消息'
      },
      faqH2: '常見問題 (FAQ)',
      faqSub: '整理香港用戶訂閱 AI 月費、免 VPN 使用及 API 慳錢最常見疑問。',
      faqs: [
        { q: '2026 年香港有哪幾款 AI 工具可以免 VPN 直接使用？', a: '香港目前可免 VPN 直接使用的主流 AI 平台包括 Google Gemini（Google AI Plus / Pro / Ultra）、Microsoft 365 Copilot、Perplexity、xAI / Grok、DeepSeek、Kimi、Qwen 通義千問、WorkBuddy 及豆包。OpenAI (ChatGPT) 及 Anthropic (Claude) 官方目前仍不支援香港直連。' },
        { q: '香港用 VPN 訂閱 ChatGPT 或 Claude 會有封號風險嗎？', a: '有風險。OpenAI 與 Anthropic 均嚴格限制不支援地區的存取與非支援地區信用卡付款，使用 VPN 註冊或長期登入有機會導致帳號停用或餘額受影響。如需合法穩定使用 GPT 或 Claude 模型，香港用戶可考慮 Microsoft 365 Copilot 或經 Azure OpenAI / Vertex AI 等企業雲端渠道。' },
        { q: '一般個人用戶應該買月費訂閱，還是用 API 按量付費更慳錢？', a: '如果每日發問少於 20 次或偶爾處理文件，使用香港免 VPN 的 DeepSeek V4 Flash、Qwen3.8-Flash 或 Doubao Seed 2.0 Lite API 按量計費，每月可能只需數元至數十元港幣。如果每日高頻寫 Code、深度研究或需要附送雲端空間，US$20 主流月費會更抵用。' },
        { q: '香港學生有什麼 AI 半價或免費優惠？', a: '認證大專或中學學生／教師可用半價 US$10/月（約 HK$78）訂閱 Perplexity Education Pro，內置 Learn Mode 溫書測驗與論文引用。零預算則可免費使用 DeepSeek V4 及 Qwen 通義千問網頁版。' },
        { q: '香港公司採購 AI 工具如何符合 PDPO 及企業數據合規？', a: '企業應選擇具商業數據保障合約、預設不將客戶資料用於模型訓練的方案，例如 Microsoft 365 Copilot Business、Google Workspace Gemini 或阿里雲香港節點 API，避免員工將機密資料貼上免費消費級或數據儲存於不受控地區的平台。' },
        { q: 'AITokenMet 的減價與優惠通知會如何發送？', a: 'AITokenMet 每日自動比對最新定價與優惠快照，只會按你勾選的追蹤平台、通知類型（如月費減價、API 降價、學生企業碼、香港免 VPN 開放）及目標關鍵字寄出個人化電郵摘要，並支援每封電郵一鍵退訂。' }
      ],
      footerHome: '首頁格價',
      footerAbout: '關於 AITokenMet 與評分準則',
      footerVerify: '我們如何核實資料',
      footerDisclosure: '聯盟行銷披露聲明',
      footerPrivacy: '私隱政策 (PDPO)',
      footerSources: '資料來源與價格核實（2026年12月）',
      footerDisclaimer: '免責聲明：以上美元定價為 2026 年 12 月公開美國定價（未計各地稅項），港幣價格按 1 USD ≈ HK$7.80 換算僅供參考。香港可用性以各供應商官方支援地區名單為準，各供應商會不定期調整地區政策及定價，訂閱前請以官方頁面為準。',
      backHome: '← 返回格價主頁',
      dataErr: '無法載入最新 data.json，現正顯示內置核實快照。請點擊「重新載入」重試。',
      retryBtn: '重新載入',
      changelogErrHint: '未能連線最新變動紀錄，現顯示內置核實紀錄。',
      // 3-Path Intent Router
      intentSubTitle: '我想買個人 AI 月費',
      intentSubDesc: '比較個人／學生月費方案、附送儲存空間及香港免 VPN 直連狀態。',
      intentSubBtn: '開始 30 秒配對 →',
      intentSubLink: '月費專頁 ↗',
      intentApiTitle: '我想用 API，按量付費',
      intentApiDesc: '比較每 1M Tokens、Context 長度、快取折扣及月度用量區間估算。',
      intentApiBtn: '打開成本計算機 →',
      intentApiLink: 'API 價目專頁 ↗',
      intentB2bTitle: '我是公司，想要企業報價',
      intentB2bDesc: '比較 Microsoft 365 Copilot、Azure OpenAI、Vertex AI 及 PDPO/DPA 合規部署。',
      intentB2bBtn: '索取免費企業報價 →',
      intentB2bLink: '企業指南 ↗',
      // Method & Link Badges
      recMethodText: '排序依據：按你選擇的用途匹配度、預算區間及香港免 VPN 條件加權計算，絕非付費排名。',
      recMethodLink: '查看我們如何核實 →',
      linkBadgeOfficial: '官方連結',
      linkBadgePartner: '合作連結',
      linkBadgeB2b: '企業轉介',
      inlineAffDisclosure: '這是合作連結；你支付的官方價格不變，我們可能收到介紹佣金。',
      btnOfficialPrice: '查看官方價格 ↗',
      btnGoOfficialSub: '前往官方訂閱 →',
      btnOfficialPricingSmall: '前往官方定價 ↗',
      promoGoOfficial: '前往優惠／官方頁 ↗',
      hkVotePromptZero: '實測過香港連線？點選回報：',
      heroCtaMatch: '30 秒幫我揀 AI →',
      heroCtaApi: '睇 API 價目 →',
      formSubmitting: '提交中，請稍候...',
      alertErrNet: '未能連線伺服器，訂閱尚未完成。請稍後重試，或電郵至 contact@aitokenmet.com。',
      alertErrServer: msg => '訂閱未能完成：' + (msg || '請檢查電郵格式後重試。'),
      b2bErrNet: '未能連線伺服器，查詢尚未送出。請稍後重試，或直接電郵至 contact@aitokenmet.com。',
      b2bErrServer: msg => '查詢未能送出：' + (msg || '請檢查資料後重試。'),
      privacyConsentHtml: '我已閱讀並同意 <a href="./privacy.html" target="_blank" rel="noopener">私隱政策 (PDPO)</a>，明白所填電郵及資料將用於處理此請求。',
      footerEnterpriseApi: '企業 API / Token 採購',
      footerPartners: '供應商／合作夥伴',
      verifiedPrefix: '核實：',
      recFitLabel: '適合誰：',
      recLimitLabel: '主要限制：',
      recVerifiedLabel: '最近核實：',
      // HK Evidence Matrix
      hkEvSummary: date => '香港可用性核實明細（' + date + '）',
      hkScopeLabels: { signup: '註冊', payment: '付款', webApp: '網頁/App', api: 'API', enterpriseCloud: '企業雲端' },
      hkScopeValLabels: { ok: '支援', limited: '受限', blocked: '不支援' },
      hkOfficialSupportLink: '官方支援頁 ↗',
      hkEvDisclaimer: '實際可用性可能因帳戶地區、付款方式或官方最新政策而異。',
      // Enhanced Calculator
      calcScenarioLabel: '用量波動情境：',
      calcScenarios: { low: '低用量 (0.7×)', mid: '標準 (1.0×)', high: '高用量 (1.6×)' },
      sliderIoRatioLabel: '輸出比例 (Output Ratio)',
      sliderIoRatioHint: pct => '自動按總 Token 調整輸入／輸出比例（目前輸出佔 ' + pct + '%）',
      calcExtrasTitle: '額外多模態與 Agent 開銷（可選）',
      extraLabels: {
        image: '圖片生成 / Vision（約 +US$3.00/月）',
        audio: '語音轉錄 / TTS（約 +US$2.50/月）',
        tools: 'Tool Calls / Agent 重試（+25% Tokens）',
        embed: 'Embeddings / RAG 向量（約 +US$0.80/月）'
      },
      calcBudgetLabel: '每月預算上限警報：',
      calcBudgetWithin: (cap, low, high) => '✓ 預算達標：目前情境下香港可用入門／主力 API 預估區間 ' + low + '–' + high + '，低於上限 ' + cap + '。',
      calcBudgetOver: (cap, low, high) => '⚠ 超出預算提醒：目前估算區間 ' + low + '–' + high + ' 已超過你設定的月度上限 ' + cap + '，建議改用月費方案或提高快取命中率。',
      calcNoticeTitle: '估算並非正式報價 · 查看計算公式與額外開支說明',
      calcNoticeBody: '實際帳單可能受匯率波動、海外信用卡手續費（約 1.95%）、各地稅項及平台最低預付儲值影響。此結果顯示低–高情境區間（0.7×–1.6×），僅供預算規劃參考。',
      calcFormulaLine: '月費區間 = [((總輸入M × (1 − 快取%) × Input單價) + (總輸入M × 快取% × Cached單價) + (總輸出M × Output單價)) × Tool係數 + 額外多模態費用] × 情境係數',
      calcRangeTag: (low, high) => '區間：' + low + '–' + high,
      // Expanded B2B
      b2bUsageLabel: '預估每月 AI / API 用量',
      b2bUsageOpts: { 'starter': '輕量 (<US$200/月)', 'growth': '中小企 (US$200–1,000/月)', 'scale': '高用量 (US$1,000–5,000/月)', 'ent': '大型部署 (>US$5,000/月)' },
      b2bWorkflowLabel: '所需模型或工作流程（可選）',
      b2bWorkflowPh: '例如：RAG 知識庫、客服自動化、寫 Code Copilot',
      b2bComplianceLabel: '合規與私隱要求（可多選）',
      b2bCompOpts: { hk_region: '香港區域節點', pdpo: 'PDPO 合規指引', dpa: '需要簽署 DPA', zero_training: '數據不作模型訓練' },
      b2bBudgetLabel: '每月預算範圍',
      b2bBudgetOpts: { 'under-5k': 'HK$5,000 以下', '5k-15k': 'HK$5,000–15,000', '15k-50k': 'HK$15,000–50,000', '50k+': 'HK$50,000 以上', 'tbd': '尚未決定 / 先評估' },
      b2bContactTimeLabel: '期望聯絡時間',
      b2bContactTimeOpts: { 'morning': '上午 (09:30–12:30)', 'afternoon': '下午 (14:00–18:00)', 'email-only': '先以電郵聯絡即可' },
      b2bDisclosureHtml: '<strong>提交後會發生什麼事？</strong>我們會於 <strong>1 個工作天內</strong> 電郵回覆香港合規方案比較及報價建議。你的資料僅用於處理本次採購評估，並受本網 PDPO 私隱政策保障。',
      b2bPartnerConsentText: '（可選）我同意 AITokenMet 在需要獲取授權代理正式報價時，將上述採購需求轉交香港授權合作夥伴聯絡。',
      dataErr: '無法載入 data.json（如在本地預覽，請用靜態伺服器開啟或部署至 GitHub Pages / Cloudflare Pages）。'
    },

    'en': {
      htmlLang: 'en',
      docTitle: 'AITokenMet — HK AI Plan & API Token Price Comparison (2026)',
      metaDesc: 'Compare ChatGPT, Claude, Google Gemini, Microsoft 365 Copilot, Perplexity, Grok, DeepSeek, Kimi, Qwen, WorkBuddy & Doubao plans and API token rates in Hong Kong, with VPN-free status badges and an interactive cost calculator.',
      brandSub: 'Hong Kong AI Plan & Token Comparison',
      tabPlans: 'AI Plans',
      tabCalc: 'Plan vs API Calculator',
      tabApi: 'API Token Rates',
      tabAgents: 'AI Agents',
      btnAlertsNav: '🔔 Price Alerts',
      currHkd: 'HK$ HKD',
      currUsd: 'US$ USD',
      billMonthly: 'Monthly',
      billAnnual: 'Annual',
      heroUpdated: (date, fx) => 'Last verified: ' + date + ' · FX 1 USD ≈ HK$' + fx.toFixed(2),
      heroH1: 'Compare Every Major AI Plan & Token Cost on One Page',
      heroSub: 'Built for Hong Kong users across ChatGPT, Claude, Google Gemini, Microsoft 365 Copilot, Perplexity, Grok, DeepSeek, Kimi, Qwen, WorkBuddy, and Doubao. Instantly see VPN-free availability in HK, best monthly value, and whether pay-as-you-go API billing saves you more.',
      statCheapestLabel: 'Lowest Paid Plan',
      statCheapestSub: 'Google AI Plus (US$4.99 · HK OK)',
      statStdLabel: 'Mainstream Sweet Spot',
      statStdSub: 'Google AI Pro · Perplexity · ChatGPT · Claude',
      statApiLabel: 'Best-Value HK API',
      statApiSub: 'DeepSeek V4 Flash · Qwen3.8-Flash',
      statEduLabel: '50% Student Deal',
      statEduSub: 'Perplexity Education Pro (US$10)',
      perMonth: ' / mo',
      perMonthShort: ' /mo',
      perSeatMonth: ' /seat/mo',
      disclosureText: 'Transparency: AITokenMet independently tracks AI pricing and Hong Kong availability. Some links may include partner referral commissions at zero extra cost to you and never affect our ratings.',
      disclosureLink: 'Affiliate Disclosure →',
      tickerTitle: 'Live AI Subscription & Token Deals',
      tickerTgBtn: '✈️ Join Telegram Alerts',
      tickerAlertBtn: '🔔 Subscribe to Price Alerts',
      promoExpiry: exp => 'Ends: ' + exp,
      promoWatchBtn: prov => '🔔 Track ' + prov + ' price drops →',
      advisorH2: '🎯 30-Second Smart Match: Find Your Best AI Plan',
      advisorSub: 'Pick your use cases, budget, and Hong Kong access requirements to get your personalized Top 3 picks.',
      btnResetAdvisor: 'Reset',
      advStep1: '1. Main use cases (multi-select):',
      advStep2: '2. Monthly budget:',
      advStep3: '3. Hong Kong access & privacy:',
      usecases: {
        office: 'Daily writing / translation / email',
        student: 'Studying / essays / homework',
        coding: 'Coding / AI Coding',
        research: 'Web research / long PDFs',
        m365: 'Office integration (Word/Excel/Teams)',
        creative: 'Image / video / social content',
        team: 'Business / team compliance'
      },
      usecaseShort: {
        office: 'Writing / Translation',
        student: 'Student / Research',
        coding: 'Coding / AI IDE',
        research: 'Search / Long PDFs',
        m365: 'Office Integration',
        creative: 'Multimodal / Content',
        team: 'Team / Compliance'
      },
      budgets: {
        free: 'Free ($0)',
        low: 'Budget (<HK$90)',
        mid: 'Standard (HK$120–240)',
        high: 'No limit / Heavy use'
      },
      regionHk: 'Must work VPN-free in HK',
      regionAll: 'VPN / overseas account OK',
      strictPrivacy: 'Exclude Mainland-hosted data (corporate compliance)',
      recSummary: ucNames => 'Top recommendations for ' + ucNames + ':',
      recEmpty: 'Your current filter is very strict (e.g. Free + no Mainland data). Try switching budget to “Budget (<HK$90)” to see Google AI Plus (HK$39/mo) or WorkBuddy Pro.',
      btnCompareTop3: 'Compare These 3 Side by Side',
      ranks: ['🥇 Top Pick', '🥈 Best Value Runner-Up', '🥉 Solid Alternative'],
      recReason: (ucText, extra, hkTail) => ucText + extra + hkTail,
      recReasonMatched: list => 'Matches ' + list + '. ',
      recReasonBalanced: 'Balanced all-round option. ',
      recReasonHkWarn: ' (Note: Requires overseas account / VPN in HK; ban risk)',
      recInCompare: '✓ Comparing',
      recAddCompare: '+ Compare',
      recGoPromo: 'View Deal →',
      recFilterProv: prov => 'All ' + prov,
      tips: {
        student: '🎓 Student Tip: Verify your .edu.hk email for 50% off Perplexity Education Pro (US$10/mo with Learn Mode & citations), or combine DeepSeek + Qwen web apps for free!',
        team: '🏢 Business Tip: HK teams with 5+ seats seeking Microsoft 365 Copilot or compliant cloud AI can request free partner quotes and trials.',
        low: '💡 Savings Tip: If you send under 20 prompts/day, pay-as-you-go HK-accessible APIs like Qwen3.8-Flash or DeepSeek V4 Flash can cost just a few HKD/month.',
        coding: '💡 Dev Tip: Coding burns input tokens quickly — test Prompt Caching in the Plan vs API Calculator (saves 80%–98% on input cost).',
        default: '💡 Unsure between a monthly plan and API billing? Use the Plan vs API Calculator to estimate your real monthly cost in 30 seconds.'
      },
      tipBtnB2b: 'Get Business Quotes →',
      tipBtnCalc: 'Open API Calculator →',
      categories: {
        all: 'All Plans',
        free: 'Free ($0)',
        student: 'Student',
        budget: 'Budget (<US$15)',
        standard: 'Standard (US$15–35)',
        power: 'Heavy / Pro (US$75+)',
        coding: 'Coding / Dev',
        research: 'Search / Research',
        team: 'Team / Business'
      },
      hkLabel: 'HK Access',
      hkAll: 'All',
      hkYes: 'VPN-Free in HK',
      hkNo: 'Blocked in HK (Red)',
      provLabel: 'Provider',
      provAll: 'All',
      searchPlaceholder: 'Search models, perks (e.g. 5TB)...',
      sorts: {
        featured: 'Editor’s Sort',
        'price-asc': 'Price: Low to High',
        'price-desc': 'Price: High to Low',
        'rating-desc': 'Rating: High to Low'
      },
      resultsCount: n => 'Showing ' + n + ' AI subscription plans',
      resultsLegendHtml: '<span style="color:#DC2626;font-weight:700;">■ Red badge</span> = Not officially supported in HK (VPN ban risk) | Select up to <strong>3 plans</strong> to compare',
      plansEmpty: 'No plans match your filters. Try loosening your criteria or clearing the search box.',
      ratingLabel: 'Overall Rating',
      bestForPrefix: 'Best for: ',
      metricModels: 'Core Models',
      metricLimits: 'Quotas / Limits',
      metricExtras: 'Perks / Extras',
      annualSavedNote: pct => 'Annual rate (save ~' + pct + '%)',
      annualHintNote: val => 'Annual from ' + val + '/mo',
      monthlyOnlyNote: 'Monthly billing only (no annual discount)',
      btnAffiliateDefault: 'Go to Offer →',
      btnQuote: 'Request Quote →',
      btnCollapseDetails: 'Hide Pros & Cons ▲',
      btnExpandDetails: 'View Pros & Cons ▼',
      btnInCompare: '✓ Added',
      btnAddCompare: '+ Compare',
      btnWatching: '✓ Watching',
      btnWatch: '🔔 Price Alert',
      prosHeading: 'Key Pros',
      consHeading: 'Limitations / Notes',
      hkVoteLabel: 'HK Community Reports:',
      voteDirectOk: '🟢 VPN-Free OK',
      voteVpnNeeded: '🔴 VPN / Blocked',
      voteCardOk: '💳 HK Card OK',
      voteSubmitting: 'Submitting...',
      voteAlready: 'Already reported today',
      voteThanks: '✓ Thanks for reporting!',
      voteFail: 'Unable to submit right now',
      voteNetErr: 'Network error, try again later',
      changelogH2: '📈 Recent AI Price Drops & Deal Changelog',
      changelogSub: 'Automatically diffs daily snapshots to log plan cuts, API reductions, and new promos.',
      changelogBtn: '🔔 Alert Me on Changes',
      changelogEmpty: 'No changelog entries yet.',
      changelogExpiry: exp => 'Ends: ' + exp,
      b2bH3: '🏢 Buying AI for a Hong Kong Team or SME?',
      b2bSub: 'Get free multi-partner quotes and compliance assessments for Microsoft 365 Copilot, Google Workspace Gemini, or HK-compliant cloud APIs (Azure OpenAI / Vertex AI / Alibaba Cloud HK).',
      b2bBtn: 'Get Free Business Quotes →',
      calcH2: 'AI Usage Estimator',
      calcSub: 'Adjust the sliders to simulate your daily usage and see whether pay-as-you-go API beats a monthly subscription.',
      presets: {
        'preset-light': 'Light Office',
        'preset-daily': 'Daily Workhorse',
        'preset-coder': 'Full-Time Coder',
        'preset-heavy': 'Heavy Agent / Research'
      },
      sliderReqsLabel: 'Daily prompts / tasks',
      sliderReqsVal: v => v + ' / day',
      sliderReqsHint: v => 'Based on 30 days/month (~' + (v * 30).toLocaleString() + ' / mo)',
      sliderInputLabel: 'Avg. Input per prompt (Tokens)',
      sliderOutputLabel: 'Avg. Output per reply (Tokens)',
      sliderCacheLabel: 'Prompt Caching hit rate',
      sliderCacheHint: 'Cached system prompts & docs cut input costs by 80%–98%',
      tokHint: (zh, en) => '~' + en.toLocaleString() + ' English words / ' + zh.toLocaleString() + ' Chinese chars',
      verdictTag: 'AITokenMet Smart Verdict',
      verdictApiTitle: save => 'API is cheaper! Save ~' + save + '/mo',
      verdictApiSub: (mid, cheapName, cheapCost) => 'At your usage, a mainstream API costs ~' + mid + '/mo (below US$20). VPN-free ' + cheapName + ' drops to just ' + cheapCost + '/mo.',
      verdictSubTitle: 'A US$20 monthly plan gives you better value!',
      verdictSubSub: (mid, flag, ref) => 'API usage would cost ~' + mid + '/mo on mainstream models (up to ' + flag + ' on flagships). Subscribing to VPN-free Google AI Pro / Perplexity Pro (' + ref + '/mo) is cheaper and simpler.',
      verdictHeavyTitle: 'Heavy user! Pick a US$100+ tier or offload to DeepSeek / Qwen API',
      verdictHeavySub: (mid, cheapName, cheapCost) => 'Mainstream API spend reaches ~' + mid + '/mo. Consider Google AI Ultra (5x) or route high-volume tasks to VPN-free ' + cheapName + ' (' + cheapCost + '/mo).',
      sumInputLabel: 'Monthly Input',
      sumOutputLabel: 'Monthly Output',
      sumSubRefLabel: 'Ref. Standard Plan ($20)',
      calcBarsH2Html: 'Estimated Monthly API Cost vs Plan <span style="font-size:12px;color:#DC2626;font-weight:700;">(Red = official API blocked in HK)</span>',
      apiH2: 'Dec 2026 AI Model API Token Rate Card',
      apiSubHtml: 'All prices per 1 million (1M) tokens. Actual bills drop further with Prompt Caching and Batch API (50% off). <strong style="color:#DC2626;">Red rows indicate official Developer APIs blocked in Hong Kong</strong> (use Azure OpenAI or Vertex AI instead).',
      apiHeaders: ['Provider', 'Model', 'HK Status / Compliant Channel', 'Latency / Speed', 'Input (/1M)', 'Output (/1M)', 'Cached / Batch', 'Invoice / Notes', 'Buy Token / Open API'],
      apiTracked: '✓ Watching',
      apiTrack: '🔔',
      btnOpenApi: 'Open API / Buy Token →',
      btnPartnerApi: 'Claim Partner Credits →',
      btnCalcBuyApi: 'Open This API Now →',
      btnCalcBuyShort: 'Open →',
      channelsH2: 'HK Compliant Model × Channel Matrix (Buy Tokens Legally)',
      channelsSub: 'Blocked from direct OpenAI, Anthropic, or AI Studio endpoints? Use these compliant cloud platforms or inference gateways in Hong Kong.',
      channelHeaders: ['Channel', 'Models Covered', 'HK Access', 'Billing / Invoice', 'HK Latency', 'Best For', 'Open'],
      heroCtaAgents: '🤖 Compare AI Agents →',
      agentsH2: '2026 Hong Kong AI Agent Platforms (12 Leading Tools)',
      agentsSub: 'Compare autonomous general agents (Manus), coding agents (Claude Code, Codex, Cursor, Devin), workflow automation (n8n, Zapier, Dify, Coze), and enterprise compliant platforms (Copilot Studio, BytePlus, Runpod).',
      agentsSubpageLink: 'Full AI Agents Page ↗',
      agentCatPills: { all: 'All Types', general: 'General', coding: 'Coding Agents', workflow: 'Workflow', enterprise: 'Enterprise' },
      agentHkPills: { all: 'All Regions', hk: '✓ HK VPN-Free', selfhost: '🛠 Self-Hostable' },
      agentHeaders: ['Type', 'Platform', 'HK Access', 'Starting Price', 'Free Tier / Billing Unit', 'Privacy & Compliance', 'Best For', 'Link'],
      agentSelfHostTag: 'Self-Host',
      agentBtnOfficial: 'Official Site →',
      agentBtnPartner: 'Partner Offer →',
      agentsEmpty: 'No AI Agent platforms match the selected filters.',
      agentTips: [
        { title: '🤖 Autonomous Tasks', text: 'Try Manus AI free monthly credits for VPN-free research, web browsing, and report generation.' },
        { title: '💻 Coding Agents Note', text: 'Cursor and Devin work in HK; Claude Code and Codex are geo-restricted — use AWS Bedrock / Azure OpenAI for compliant teams.' },
        { title: '🏢 PDPO Self-Hosting', text: 'Self-host open-source n8n or Dify on HK servers with Alibaba Cloud HK or Azure APIs for full data control.' }
      ],
      heroCtaToken: '⚡ Buy Token / Open API →',
      footerSecurity: 'Security & Compliance',
      cmpSelected: n => 'Comparing (' + n + '/3):',
      cmpShare: '🔗 Copy Compare Link',
      cmpModalShare: '🔗 Copy Share Link',
      cmpCopied: '✓ Link Copied!',
      cmpClear: 'Clear',
      cmpOpen: 'Compare Now',
      cmpModalTitle: 'Side-by-Side Plan Comparison',
      cmpItemCol: 'Feature',
      cmpRows: ['HK Availability', 'Provider', 'Effective Price', 'Annual Rate', 'Editor Badge', 'Rating', 'Core Models', 'Quotas & Limits', 'Perks / API Credits', 'Best For'],
      cmpNoAnnual: 'No annual discount',
      b2bModalTitle: 'Request Free HK Business AI Quotes',
      b2bCompanyLabel: 'Company Name *',
      b2bCompanyPh: 'e.g. ABC Limited',
      b2bContactLabel: 'Contact Name *',
      b2bContactPh: 'Alex Chan',
      b2bEmailLabel: 'Work Email *',
      b2bSeatsLabel: 'Estimated Seats',
      b2bSeatOpts: { '2-10': '2 – 10 seats', '11-50': '11 – 50 seats', '51-300': '51 – 300 seats', '300+': '300+ seats' },
      b2bInterestLabel: 'Plans / Requirements',
      b2bInterestPh: 'e.g. Microsoft 365 Copilot / Azure OpenAI / Alibaba Cloud Qwen',
      b2bNotesLabel: 'Notes (optional)',
      b2bNotesPh: 'e.g. SFC/PDPO compliance, using Google Workspace or M365...',
      b2bSubmit: 'Submit Free Quote Request',
      b2bSuccess: (company, email) => '✓ Received quote request for “' + company + '”! We will email ' + email + ' within 1 business day.',
      alertModalTitle: '🔔 Set Up AI Price Drop & Promo Alerts',
      alertIntro: 'Get notified whenever your tracked AI plans drop in price, API token rates fall, free credits launch, or Hong Kong VPN-free access opens.',
      alertStep1: '1. Choose AI platforms to track (multi-select):',
      alertStep2: '2. Notification types (multi-select):',
      alertStep3: '3. Email Address *',
      alertChannelLabel: 'Preferred channel (optional)',
      alertChannelOpts: {
        email: 'Instant Email Alerts (personalized to your picks)',
        'email+tg': 'Email + Telegram Deals Channel'
      },
      alertTargetLabel: 'Specific model or target price (optional)',
      alertTargetPh: 'e.g. Claude Sonnet API cut / Google AI Pro deal',
      alertSubmit: 'Enable Free Price Alerts',
      alertTgLink: '✈️ Also Join AITokenMet Telegram Channel',
      alertSuccess: (email, provs) => '✓ Price alerts enabled for ' + email + '! Tracking: ' + provs + '.',
      alertChipProviders: { '全部平台': 'All Platforms', 'OpenAI': 'OpenAI / ChatGPT', 'Anthropic': 'Anthropic / Claude', 'Google': 'Google Gemini', 'Microsoft': 'Microsoft 365 Copilot', 'DeepSeek': 'DeepSeek', 'Kimi': 'Kimi', 'Qwen': 'Qwen', 'WorkBuddy': 'WorkBuddy', 'Perplexity': 'Perplexity', 'xAI / X': 'xAI / Grok', '豆包': 'Doubao' },
      alertChipTypes: {
        '月費限時減價 / 首月優惠': 'Subscription deals / promos',
        'API Token 降價 / 免費額度': 'API price cuts / free credits',
        '學生 / 企業獨家優惠碼': 'Student / business codes',
        '香港開放免 VPN 直連消息': 'HK VPN-free access updates'
      },
      faqH2: 'Frequently Asked Questions (FAQ)',
      faqSub: 'Key questions Hong Kong users ask about AI subscriptions, VPN-free access, and API costs.',
      faqs: [
        { q: 'Which AI tools work VPN-free in Hong Kong in 2026?', a: 'Mainstream platforms accessible VPN-free in HK include Google Gemini (AI Plus / Pro / Ultra), Microsoft 365 Copilot, Perplexity, xAI / Grok, DeepSeek, Kimi, Qwen, WorkBuddy, and Doubao. OpenAI (ChatGPT) and Anthropic (Claude) remain officially blocked for direct HK access.' },
        { q: 'Is there a ban risk using a VPN for ChatGPT or Claude in HK?', a: 'Yes. OpenAI and Anthropic actively enforce regional restrictions and block unsupported payment cards. Using a VPN may trigger account suspension. For compliant daily access to GPT or Claude in HK, consider Microsoft 365 Copilot or enterprise clouds like Azure OpenAI / Vertex AI.' },
        { q: 'Should individuals buy a monthly plan or pay-as-you-go API?', a: 'If you send fewer than 20 prompts a day, HK-accessible APIs like DeepSeek V4 Flash, Qwen3.8-Flash, or Doubao Seed 2.0 Lite can cost only a few HKD per month. Heavy daily coders, researchers, or users wanting cloud storage get better value from a US$20 subscription.' },
        { q: 'What student discounts are available in Hong Kong?', a: 'Verified students and educators get 50% off Perplexity Education Pro at US$10/mo (~HK$78), including Learn Mode quizzes and inline citations. For free, DeepSeek V4 and Qwen web apps are great options.' },
        { q: 'How can HK companies adopt AI while complying with PDPO?', a: 'Choose commercial plans with zero-training data contracts, such as Microsoft 365 Copilot Business, Google Workspace Gemini, or Alibaba Cloud HK APIs. Avoid pasting confidential data into free consumer or Mainland-hosted services.' },
        { q: 'How does AITokenMet send price drop alerts?', a: 'AITokenMet diffs pricing snapshots daily and sends personalized email digests matching only the platforms, alert types, and keywords you selected — with one-click unsubscribe in every email.' }
      ],
      footerHome: 'Home',
      footerAbout: 'About AITokenMet & Methodology',
      footerVerify: 'How We Verify Data',
      footerDisclosure: 'Affiliate Disclosure',
      footerPrivacy: 'Privacy Policy (PDPO)',
      footerSources: 'Sources & Verification (Dec 2026)',
      footerDisclaimer: 'Disclaimer: USD prices reflect public US list pricing as of Dec 2026 (excl. taxes). HKD figures use 1 USD ≈ HK$7.80 for reference only. Availability follows each vendor’s official policy and may change without notice.',
      backHome: '← Back to Comparison',
      dataErr: 'Could not load live data.json; showing verified static fallback. Click Retry to reload.',
      retryBtn: 'Retry',
      changelogErrHint: 'Unable to reach live changelog; showing built-in verified entries.',
      // 3-Path Intent Router
      intentSubTitle: 'Personal AI Subscription',
      intentSubDesc: 'Compare personal & student monthly plans, bundled storage, and VPN-free HK access.',
      intentSubBtn: 'Start 30s Match →',
      intentSubLink: 'Plans Guide ↗',
      intentApiTitle: 'Pay-As-You-Go API',
      intentApiDesc: 'Compare per-1M token rates, context windows, caching discounts, and monthly cost ranges.',
      intentApiBtn: 'Open Cost Calculator →',
      intentApiLink: 'API Rate Card ↗',
      intentB2bTitle: 'Enterprise / Business Quote',
      intentB2bDesc: 'Deploy Microsoft 365 Copilot, Azure OpenAI, Vertex AI & PDPO/DPA-compliant solutions.',
      intentB2bBtn: 'Request Free Quote →',
      intentB2bLink: 'Enterprise Guide ↗',
      // Method & Link Badges
      recMethodText: 'Ranking rule: weighted by your selected use cases, budget, and HK access — never paid placement.',
      recMethodLink: 'How we verify →',
      linkBadgeOfficial: 'Official Link',
      linkBadgePartner: 'Partner Link',
      linkBadgeB2b: 'Business Referral',
      inlineAffDisclosure: 'Partner link: you pay the exact official price; we may earn a referral commission.',
      btnOfficialPrice: 'Official Pricing ↗',
      btnGoOfficialSub: 'Go to Official Plan →',
      btnOfficialPricingSmall: 'Official Pricing ↗',
      promoGoOfficial: 'View Offer / Official ↗',
      hkVotePromptZero: 'Tested HK access? Report it:',
      heroCtaMatch: '30-Sec AI Match →',
      heroCtaApi: 'See API Rates →',
      formSubmitting: 'Submitting...',
      alertErrNet: 'Network error: subscription was not saved. Please retry or email contact@aitokenmet.com.',
      alertErrServer: msg => 'Could not subscribe: ' + (msg || 'Please verify your email and retry.'),
      b2bErrNet: 'Network error: inquiry was not sent. Please retry or email contact@aitokenmet.com.',
      b2bErrServer: msg => 'Could not submit inquiry: ' + (msg || 'Please check your details and retry.'),
      privacyConsentHtml: 'I have read and agree to the <a href="./privacy.html" target="_blank" rel="noopener">Privacy Policy (PDPO)</a> and consent to using my details to process this request.',
      footerEnterpriseApi: 'Enterprise API / Token',
      footerPartners: 'Partners & Vendors',
      verifiedPrefix: 'Verified: ',
      recFitLabel: 'Best for: ',
      recLimitLabel: 'Key limit: ',
      recVerifiedLabel: 'Verified: ',
      // HK Evidence Matrix
      hkEvSummary: date => 'HK Availability Evidence (' + date + ')',
      hkScopeLabels: { signup: 'Signup', payment: 'Payment', webApp: 'Web/App', api: 'API', enterpriseCloud: 'Enterprise Cloud' },
      hkScopeValLabels: { ok: 'OK', limited: 'Limited', blocked: 'Blocked' },
      hkOfficialSupportLink: 'Official support ↗',
      hkEvDisclaimer: 'Actual access may vary by account region, payment method, or latest vendor policy.',
      // Enhanced Calculator
      calcScenarioLabel: 'Usage variance scenario:',
      calcScenarios: { low: 'Low (0.7×)', mid: 'Standard (1.0×)', high: 'High Peak (1.6×)' },
      sliderIoRatioLabel: 'Output Ratio',
      sliderIoRatioHint: pct => 'Scales input/output mix proportionally (output currently ' + pct + '%)',
      calcExtrasTitle: 'Extra Multimodal & Agent Overhead (optional)',
      extraLabels: {
        image: 'Image / Vision (+US$3.00/mo est.)',
        audio: 'Audio / TTS (+US$2.50/mo est.)',
        tools: 'Tool Calls / Agent Retries (+25% tokens)',
        embed: 'Embeddings / RAG (+US$0.80/mo est.)'
      },
      calcBudgetLabel: 'Monthly budget cap alert:',
      calcBudgetWithin: (cap, low, high) => '✓ Within budget: estimated HK-accessible range ' + low + '–' + high + ' stays under your ' + cap + ' cap.',
      calcBudgetOver: (cap, low, high) => '⚠ Over budget warning: estimated range ' + low + '–' + high + ' exceeds your ' + cap + ' cap. Consider a monthly plan or higher caching.',
      calcNoticeTitle: 'Estimates are not formal quotes · View formula & extra costs',
      calcNoticeBody: 'Actual bills may vary due to FX rates, overseas card fees (~1.95%), taxes, and minimum prepaid top-ups. Ranges show 0.7×–1.6× usage variance for planning only.',
      calcFormulaLine: 'Range = [((InM × (1 − Cache%) × InRate) + (InM × Cache% × CacheRate) + (OutM × OutRate)) × ToolFactor + Extras] × ScenarioFactor',
      calcRangeTag: (low, high) => 'Range: ' + low + '–' + high,
      // Expanded B2B
      b2bUsageLabel: 'Est. Monthly AI / API Spend',
      b2bUsageOpts: { 'starter': 'Starter (<US$200/mo)', 'growth': 'SME (US$200–1,000/mo)', 'scale': 'High Volume (US$1,000–5,000/mo)', 'ent': 'Enterprise (>US$5,000/mo)' },
      b2bWorkflowLabel: 'Models / Workflows Needed (optional)',
      b2bWorkflowPh: 'e.g. RAG knowledge base, support bot, coding copilot',
      b2bComplianceLabel: 'Compliance & Privacy Needs',
      b2bCompOpts: { hk_region: 'HK Region Node', pdpo: 'PDPO Guidance', dpa: 'Signed DPA', zero_training: 'Zero Model Training' },
      b2bBudgetLabel: 'Monthly Budget Range',
      b2bBudgetOpts: { 'under-5k': 'Under HK$5,000', '5k-15k': 'HK$5,000–15,000', '15k-50k': 'HK$15,000–50,000', '50k+': 'HK$50,000+', 'tbd': 'TBD / Exploring' },
      b2bContactTimeLabel: 'Preferred Contact Window',
      b2bContactTimeOpts: { 'morning': 'Morning (09:30–12:30)', 'afternoon': 'Afternoon (14:00–18:00)', 'email-only': 'Email only is fine' },
      b2bDisclosureHtml: '<strong>What happens next?</strong> We reply within <strong>1 business day</strong> with Hong Kong compliant options and pricing advice. Data is used strictly for procurement evaluation under our PDPO policy.',
      b2bPartnerConsentText: '(Optional) I consent to AITokenMet sharing these inquiry details with authorized Hong Kong partners solely to obtain official comparable quotes.'
    }
  };

  function getUI(lang) {
    if (lang === 'en') return UI.en;
    if (lang === 'zh-CN') {
      const base = UI['zh-HK'];
      return new Proxy(base, {
        get(target, prop) {
          const val = target[prop];
          if (typeof val === 'string') return toZhCN(val);
          if (typeof val === 'function') {
            return function (...args) {
              const out = val(...args);
              return typeof out === 'string' ? toZhCN(out) : out;
            };
          }
          if (Array.isArray(val)) {
            return val.map(item => {
              if (typeof item === 'string') return toZhCN(item);
              if (item && typeof item === 'object') {
                const o = {};
                Object.keys(item).forEach(k => { o[k] = typeof item[k] === 'string' ? toZhCN(item[k]) : item[k]; });
                return o;
              }
              return item;
            });
          }
          if (val && typeof val === 'object') {
            const o = {};
            Object.keys(val).forEach(k => { o[k] = typeof val[k] === 'string' ? toZhCN(val[k]) : val[k]; });
            return o;
          }
          return val;
        }
      });
    }
    return UI['zh-HK'];
  }

  function localizePlan(plan, lang) {
    if (!plan) return plan;
    if (lang === 'en') {
      const tr = (plan.en && typeof plan.en === 'object') ? plan.en : PLANS_EN[plan.id];
      return tr ? Object.assign({}, plan, tr) : plan;
    }
    if (lang === 'zh-CN') {
      return Object.assign({}, plan, {
        name: toZhCN(plan.name),
        badge: toZhCN(plan.badge),
        perk: toZhCN(plan.perk),
        models: toZhCN(plan.models),
        limits: toZhCN(plan.limits),
        extras: toZhCN(plan.extras),
        bestFor: toZhCN(plan.bestFor),
        pros: (plan.pros || []).map(toZhCN),
        cons: (plan.cons || []).map(toZhCN)
      });
    }
    return plan;
  }

  function localizeApiModel(m, lang) {
    if (!m) return m;
    if (lang === 'en') {
      const tr = (m.en && typeof m.en === 'object') ? m.en : API_MODELS_EN[m.model];
      return tr ? Object.assign({}, m, tr) : m;
    }
    if (lang === 'zh-CN') {
      return Object.assign({}, m, {
        hkNote: toZhCN(m.hkNote),
        tier: toZhCN(m.tier),
        note: toZhCN(m.note)
      });
    }
    return m;
  }

  function localizePromo(pr, lang) {
    if (!pr) return pr;
    if (lang === 'en') {
      const tr = (pr.en && typeof pr.en === 'object') ? pr.en : PROMOS_EN[pr.id];
      return tr ? Object.assign({}, pr, tr) : pr;
    }
    if (lang === 'zh-CN') {
      return Object.assign({}, pr, {
        tag: toZhCN(pr.tag),
        title: toZhCN(pr.title),
        expires: toZhCN(pr.expires)
      });
    }
    return pr;
  }

  function localizeChangelogItem(item, lang) {
    if (!item) return item;
    if (lang === 'en') {
      const tr = CHANGELOG_EN[item.event_key];
      return tr ? Object.assign({}, item, tr) : item;
    }
    if (lang === 'zh-CN') {
      return Object.assign({}, item, {
        category_label: toZhCN(item.category_label),
        title: toZhCN(item.title),
        summary: toZhCN(item.summary),
        expires: item.expires ? toZhCN(item.expires) : item.expires
      });
    }
    return item;
  }

  function getLocalizedHkStatus(plan, lang, providerMeta) {
    // Data-driven lookup: plan.hkStatus -> providerMeta[provider].hkStatus -> generic fallback
    const rawStatus =
      (plan && plan.hkStatus) ||
      (providerMeta && plan && providerMeta[plan.provider] && providerMeta[plan.provider].hkStatus) ||
      null;

    if (rawStatus) {
      if (lang === 'en' && rawStatus.en) {
        return {
          available: Boolean(rawStatus.available),
          label: rawStatus.en.label || rawStatus.label,
          note: rawStatus.en.note || rawStatus.note
        };
      }
      if (lang === 'zh-CN') {
        return {
          available: Boolean(rawStatus.available),
          label: toZhCN(rawStatus.label),
          note: toZhCN(rawStatus.note)
        };
      }
      return {
        available: Boolean(rawStatus.available),
        label: rawStatus.label,
        note: rawStatus.note
      };
    }

    const fallback = { available: true, label: '香港免 VPN 可用', note: '請以各供應商官方支援地區名單為準' };
    if (lang === 'en') return { available: true, label: 'VPN-Free in HK', note: 'Refer to vendor official supported regions' };
    if (lang === 'zh-CN') return { available: true, label: toZhCN(fallback.label), note: toZhCN(fallback.note) };
    return fallback;
  }

  function setText(el, txt) { if (el) el.textContent = txt; }
  function setSelText(sel, txt) { const el = document.querySelector(sel); if (el) el.textContent = txt; }
  function setSelHtml(sel, html) { const el = document.querySelector(sel); if (el) el.innerHTML = html; }

  function applyStaticTranslations(lang) {
    const t = getUI(lang);
    document.documentElement.lang = t.htmlLang;
    document.title = t.docTitle;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', t.metaDesc);

    // Language toggle buttons
    ['zh-HK', 'zh-CN', 'en'].forEach(l => {
      const btn = document.getElementById('lang-' + l.toLowerCase());
      if (btn) btn.classList.toggle('active', l === lang);
    });

    setSelText('.brand-sub', t.brandSub);
    setText(document.getElementById('tab-plans'), t.tabPlans);
    setText(document.getElementById('tab-calc'), t.tabCalc);
    setText(document.getElementById('tab-api'), t.tabApi);
    setText(document.getElementById('tab-agents'), t.tabAgents);

    const alertNav = document.getElementById('btn-open-alerts');
    if (alertNav) {
      const dot = document.getElementById('promo-count-dot');
      const dotCount = dot ? dot.textContent : '0';
      alertNav.innerHTML = t.btnAlertsNav + ' <span class="promo-count-dot" id="promo-count-dot">' + dotCount + '</span>';
    }
    setText(document.getElementById('curr-hkd'), t.currHkd);
    setText(document.getElementById('curr-usd'), t.currUsd);
    setText(document.getElementById('bill-monthly'), t.billMonthly);
    setText(document.getElementById('bill-annual'), t.billAnnual);

    setSelText('.hero h1', t.heroH1);
    setSelText('.hero-inner > p', t.heroSub);
    setSelText('#intent-sub .intent-card-title', t.intentSubTitle);
    setSelText('#intent-sub .intent-card-desc', t.intentSubDesc);
    setSelText('#intent-sub .intent-main-btn', t.intentSubBtn);
    setSelText('#intent-sub .intent-sublink', t.intentSubLink);
    setSelText('#intent-api .intent-card-title', t.intentApiTitle);
    setSelText('#intent-api .intent-card-desc', t.intentApiDesc);
    setSelText('#intent-api .intent-main-btn', t.intentApiBtn);
    setSelText('#intent-api .intent-sublink', t.intentApiLink);
    setSelText('#intent-b2b .intent-card-title', t.intentB2bTitle);
    setSelText('#intent-b2b .intent-card-desc', t.intentB2bDesc);
    setSelText('#intent-b2b .intent-main-btn', t.intentB2bBtn);
    setSelText('#intent-b2b .intent-sublink', t.intentB2bLink);
    setText(document.getElementById('hero-cta-token'), t.heroCtaToken);
    setText(document.getElementById('hero-cta-match'), t.heroCtaMatch);
    setText(document.getElementById('hero-cta-agents'), t.heroCtaAgents);
    setText(document.getElementById('hero-cta-api'), t.heroCtaApi);
    setSelHtml('#alert-privacy-consent-text', t.privacyConsentHtml);
    setSelHtml('#b2b-privacy-consent-text', t.privacyConsentHtml);
    const statLabels = document.querySelectorAll('.hero-stat-label');
    const statSubs = document.querySelectorAll('.hero-stat-sub');
    if (statLabels.length >= 4) {
      statLabels[0].textContent = t.statCheapestLabel;
      statLabels[1].textContent = t.statStdLabel;
      statLabels[2].textContent = t.statApiLabel;
      statLabels[3].textContent = t.statEduLabel;
    }
    if (statSubs.length >= 4) {
      statSubs[0].textContent = t.statCheapestSub;
      statSubs[1].textContent = t.statStdSub;
      statSubs[2].textContent = t.statApiSub;
      statSubs[3].textContent = t.statEduSub;
    }

    setSelText('.disclosure-strip > span', t.disclosureText);
    setSelText('.disclosure-strip > a', t.disclosureLink);
    const tTitle = document.querySelector('.promo-ticker-title');
    if (tTitle) tTitle.innerHTML = '<span class="pulse-dot"></span>' + t.tickerTitle;
    setText(document.getElementById('btn-ticker-tg'), t.tickerTgBtn);
    setText(document.getElementById('btn-ticker-alert'), t.tickerAlertBtn);

    setSelText('.advisor-title-wrap h2', t.advisorH2);
    setSelText('.advisor-title-wrap p', t.advisorSub);
    setText(document.getElementById('btn-reset-advisor'), t.btnResetAdvisor);
    const stepLabels = document.querySelectorAll('.advisor-step-label');
    if (stepLabels.length >= 3) {
      stepLabels[0].textContent = t.advStep1;
      stepLabels[1].textContent = t.advStep2;
      stepLabels[2].textContent = t.advStep3;
    }
    document.querySelectorAll('#advisor-usecases .usecase-pill').forEach(b => {
      if (t.usecases[b.dataset.uc]) b.textContent = t.usecases[b.dataset.uc];
    });
    document.querySelectorAll('#advisor-budget .prov-pill').forEach(b => {
      if (t.budgets[b.dataset.budget]) b.textContent = t.budgets[b.dataset.budget];
    });
    setText(document.getElementById('ar-hk'), t.regionHk);
    setText(document.getElementById('ar-all'), t.regionAll);
    setSelText('.advisor-check span', t.strictPrivacy);
    setSelText('#rec-method-text', t.recMethodText);
    setSelText('#rec-method-link', t.recMethodLink);
    setText(document.getElementById('btn-compare-top3'), t.btnCompareTop3);

    document.querySelectorAll('#category-pills .cat-pill').forEach(b => {
      if (t.categories[b.dataset.cat]) b.textContent = t.categories[b.dataset.cat];
    });
    const filterLabels = document.querySelectorAll('.filter-label');
    if (filterLabels.length >= 2) {
      filterLabels[0].textContent = t.hkLabel;
      filterLabels[1].textContent = t.provLabel;
    }
    setText(document.getElementById('hk-all'), t.hkAll);
    setText(document.getElementById('hk-yes'), t.hkYes);
    setText(document.getElementById('hk-no'), t.hkNo);
    setText(document.getElementById('prov-all'), t.provAll);
    const searchInput = document.getElementById('plan-search');
    if (searchInput) searchInput.placeholder = t.searchPlaceholder;
    document.querySelectorAll('#plan-sort option').forEach(opt => {
      if (t.sorts[opt.value]) opt.textContent = t.sorts[opt.value];
    });
    const metaDivs = document.querySelectorAll('.results-meta > div');
    if (metaDivs.length >= 2) metaDivs[1].innerHTML = t.resultsLegendHtml;

    setSelText('.changelog-header h2', t.changelogH2);
    setSelText('.changelog-header p', t.changelogSub);
    setText(document.getElementById('btn-changelog-alert'), t.changelogBtn);

    setSelText('.b2b-banner h3', t.b2bH3);
    setSelText('.b2b-banner p', t.b2bSub);
    setText(document.getElementById('btn-open-b2b'), t.b2bBtn);

    setSelText('#view-calc .calc-grid > .card:first-child h2', t.calcH2);
    setSelText('#view-calc .calc-grid > .card:first-child .card-desc', t.calcSub);
    Object.keys(t.presets).forEach(pid => setText(document.getElementById(pid), t.presets[pid]));
    setSelText('#calc-scenario-label', t.calcScenarioLabel);
    document.querySelectorAll('#calc-scenario .calc-scenario-btn').forEach(b => {
      if (t.calcScenarios[b.dataset.sc]) b.textContent = t.calcScenarios[b.dataset.sc];
    });
    const sLabels = document.querySelectorAll('#view-calc .slider-label');
    if (sLabels.length >= 5) {
      sLabels[0].textContent = t.sliderReqsLabel;
      sLabels[1].textContent = t.sliderInputLabel;
      sLabels[2].textContent = t.sliderOutputLabel;
      sLabels[3].textContent = t.sliderIoRatioLabel;
      sLabels[4].textContent = t.sliderCacheLabel;
    } else if (sLabels.length >= 4) {
      sLabels[0].textContent = t.sliderReqsLabel;
      sLabels[1].textContent = t.sliderInputLabel;
      sLabels[2].textContent = t.sliderOutputLabel;
      sLabels[3].textContent = t.sliderCacheLabel;
    }
    setSelText('#hint-cache', t.sliderCacheHint);
    setSelText('#calc-extras-title', t.calcExtrasTitle);
    Object.keys(t.extraLabels).forEach(k => setSelText('label[for="extra-' + k + '"] span', t.extraLabels[k]));
    setSelText('label[for="in-budget-cap"]', t.calcBudgetLabel);
    setSelText('#calc-formula summary', t.calcNoticeTitle);
    setSelText('#calc-notice-body', t.calcNoticeBody);
    setSelText('#calc-formula-code', t.calcFormulaLine);
    setSelText('.verdict-tag', t.verdictTag);
    const mLabels = document.querySelectorAll('#view-calc .mini-stat-label');
    if (mLabels.length >= 3) {
      mLabels[0].textContent = t.sumInputLabel;
      mLabels[1].textContent = t.sumOutputLabel;
      mLabels[2].textContent = t.sumSubRefLabel;
    }
    setSelHtml('#view-calc .calc-grid > .card:nth-child(2) h2', t.calcBarsH2Html);

    setSelText('#view-api h2', t.apiH2);
    setSelHtml('#view-api .card-desc', t.apiSubHtml);
    setSelText('#channels-h2', t.channelsH2);
    setSelText('#channels-sub', t.channelsSub);
    document.querySelectorAll('#api-channels-table thead th').forEach((th, idx) => {
      if (t.channelHeaders && t.channelHeaders[idx]) th.textContent = t.channelHeaders[idx];
    });
    document.querySelectorAll('#api-models-table thead th').forEach((th, idx) => {
      if (t.apiHeaders[idx]) th.textContent = t.apiHeaders[idx];
    });

    setText(document.getElementById('agents-h2'), t.agentsH2);
    setText(document.getElementById('agents-sub'), t.agentsSub);
    setText(document.getElementById('agents-subpage-link'), t.agentsSubpageLink);
    document.querySelectorAll('#agent-cat-pills .cat-pill').forEach(b => {
      if (t.agentCatPills && t.agentCatPills[b.dataset.acat]) b.textContent = t.agentCatPills[b.dataset.acat];
    });
    document.querySelectorAll('#agent-hk-pills .prov-pill').forEach(b => {
      if (t.agentHkPills && t.agentHkPills[b.dataset.ahk]) b.textContent = t.agentHkPills[b.dataset.ahk];
    });
    document.querySelectorAll('#ai-agents-table thead th').forEach((th, idx) => {
      if (t.agentHeaders && t.agentHeaders[idx]) th.textContent = t.agentHeaders[idx];
    });
    document.querySelectorAll('#agent-tips .agent-tip-box').forEach((box, idx) => {
      if (t.agentTips && t.agentTips[idx]) {
        const st = box.querySelector('strong');
        const sp = box.querySelector('span');
        if (st) st.textContent = t.agentTips[idx].title;
        if (sp) sp.textContent = t.agentTips[idx].text;
      }
    });

    setText(document.getElementById('btn-share-compare'), t.cmpShare);
    setText(document.getElementById('btn-modal-share-compare'), t.cmpModalShare);
    setText(document.getElementById('btn-clear-compare'), t.cmpClear);
    setText(document.getElementById('btn-open-compare'), t.cmpOpen);
    setSelText('#compare-modal .modal-header h3', t.cmpModalTitle);

    setSelText('#b2b-modal .modal-header h3', t.b2bModalTitle);
    setSelText('label[for="b2b-company"]', t.b2bCompanyLabel);
    const bc = document.getElementById('b2b-company'); if (bc) bc.placeholder = t.b2bCompanyPh;
    setSelText('label[for="b2b-contact"]', t.b2bContactLabel);
    const bct = document.getElementById('b2b-contact'); if (bct) bct.placeholder = t.b2bContactPh;
    setSelText('label[for="b2b-email"]', t.b2bEmailLabel);
    setSelText('label[for="b2b-seats"]', t.b2bSeatsLabel);
    document.querySelectorAll('#b2b-seats option').forEach(opt => {
      if (t.b2bSeatOpts[opt.value]) opt.textContent = t.b2bSeatOpts[opt.value];
    });
    setSelText('label[for="b2b-interest"]', t.b2bInterestLabel);
    const bi = document.getElementById('b2b-interest'); if (bi) bi.placeholder = t.b2bInterestPh;
    setSelText('label[for="b2b-usage"]', t.b2bUsageLabel);
    document.querySelectorAll('#b2b-usage option').forEach(opt => {
      if (t.b2bUsageOpts[opt.value]) opt.textContent = t.b2bUsageOpts[opt.value];
    });
    setSelText('label[for="b2b-workflow"]', t.b2bWorkflowLabel);
    const bw = document.getElementById('b2b-workflow'); if (bw) bw.placeholder = t.b2bWorkflowPh;
    setSelText('#b2b-compliance-label', t.b2bComplianceLabel);
    Object.keys(t.b2bCompOpts).forEach(k => setSelText('#b2b-comp-' + k + '-label', t.b2bCompOpts[k]));
    setSelText('label[for="b2b-budget"]', t.b2bBudgetLabel);
    document.querySelectorAll('#b2b-budget option').forEach(opt => {
      if (t.b2bBudgetOpts[opt.value]) opt.textContent = t.b2bBudgetOpts[opt.value];
    });
    setSelText('label[for="b2b-contact-time"]', t.b2bContactTimeLabel);
    document.querySelectorAll('#b2b-contact-time option').forEach(opt => {
      if (t.b2bContactTimeOpts[opt.value]) opt.textContent = t.b2bContactTimeOpts[opt.value];
    });
    setSelHtml('#b2b-disclosure-text', t.b2bDisclosureHtml);
    setSelText('#b2b-partner-consent-text', t.b2bPartnerConsentText);
    setSelText('label[for="b2b-notes"]', t.b2bNotesLabel);
    const bn = document.getElementById('b2b-notes'); if (bn) bn.placeholder = t.b2bNotesPh;
    setSelText('#b2b-form button[type="submit"]', t.b2bSubmit);

    setSelText('#alert-modal .modal-header h3', t.alertModalTitle);
    setSelText('#alert-modal .modal-body > p', t.alertIntro);
    const aLabels = document.querySelectorAll('#alert-form .form-field > label');
    if (aLabels.length >= 2) {
      aLabels[0].textContent = t.alertStep1;
      aLabels[1].textContent = t.alertStep2;
    }
    setSelText('label[for="alert-email"]', t.alertStep3);
    setSelText('label[for="alert-channel"]', t.alertChannelLabel);
    document.querySelectorAll('#alert-channel option').forEach(opt => {
      if (t.alertChannelOpts[opt.value]) opt.textContent = t.alertChannelOpts[opt.value];
    });
    setSelText('label[for="alert-target"]', t.alertTargetLabel);
    const at = document.getElementById('alert-target'); if (at) at.placeholder = t.alertTargetPh;
    setSelText('#alert-form button[type="submit"]', t.alertSubmit);
    setText(document.getElementById('alert-tg-link'), t.alertTgLink);
    document.querySelectorAll('#alert-providers .alert-chip').forEach(b => {
      if (t.alertChipProviders[b.dataset.ap]) b.textContent = t.alertChipProviders[b.dataset.ap];
    });
    document.querySelectorAll('#alert-types .alert-chip').forEach(b => {
      if (t.alertChipTypes[b.dataset.at]) b.textContent = t.alertChipTypes[b.dataset.at];
    });

    setSelText('#faq-section h2', t.faqH2);
    setSelText('#faq-section .card-desc', t.faqSub);
    document.querySelectorAll('#faq-section .faq-item').forEach((item, idx) => {
      if (!t.faqs[idx]) return;
      const sum = item.querySelector('summary');
      const ans = item.querySelector('.faq-answer');
      if (sum) sum.textContent = t.faqs[idx].q;
      if (ans) ans.textContent = t.faqs[idx].a;
    });

    const footerLinks = document.querySelectorAll('.footer-nav a');
    const langQuery = lang === 'zh-HK' ? '' : '?lang=' + encodeURIComponent(lang);
    const linkDefs = [
      ['./index.html', t.footerHome],
      ['./verify.html', t.footerVerify],
      ['./security.html', t.footerSecurity],
      ['./about.html', t.footerAbout],
      ['./disclosure.html', t.footerDisclosure],
      ['./privacy.html', t.footerPrivacy],
      ['./partners.html', t.footerPartners]
    ];
    footerLinks.forEach((a, idx) => {
      if (linkDefs[idx]) {
        a.href = linkDefs[idx][0] + langQuery;
        a.textContent = linkDefs[idx][1];
      }
    });
    setSelText('.footer h4', t.footerSources);
    setSelText('.footer > p', t.footerDisclaimer);
  }

  const LEGAL_PAGES = {
    about: {
      'zh-HK': {
        title: '關於我們 — AITokenMet',
        html: `<h1>關於 AITokenMet 與評分準則</h1>
<p><strong>最後更新日期：2026 年 12 月 24 日</strong></p>
<p><strong>AITokenMet</strong> 由香港獨立顧問與數碼合規團隊 <strong>SolveFC Consultancy Limited</strong> 營運，專為香港個人用戶、學生、開發者及中小企提供 AI 模型月費與 API Token 格價比較。官方聯絡電郵：<code>contact@aitokenmet.com</code>。</p>
<h2>為什麼建立 AITokenMet？</h2>
<p>AI 訂閱收費與 Token 價目變化極快，加上香港面臨獨特的官方地區限制（例如部分美國模型不支援香港直連、部分服務只支援網頁版而不支援 Developer API）。我們致力提供清晰、透明、以港幣直覺呈現的獨立比較工具。</p>
<h2>綜合評分「★ 5.0」點樣計算？</h2>
<p>每張方案卡上顯示的評分（例如 <code>★ 4.7</code>）均按以下 <strong>5 項公開權重加權計算（滿分 5.0 分）</strong>，絕不會因商業佣金而改動：</p>
<ul>
  <li><strong>性價比（30%）</strong>：比較同級別模型下的每美元額度、年繳折扣及附送雲端儲存／工具福利。</li>
  <li><strong>香港可用性與穩定度（25%）</strong>：能否免 VPN 直連註冊、使用及以香港信用卡付款；需 VPN 會有明顯扣分。</li>
  <li><strong>模型能力與上下文（25%）</strong>：主力模型質素、長文本 Context 長度、編程及多模態表現。</li>
  <li><strong>額度與條款透明度（10%）</strong>：是否公開清晰披露每日／每 5 小時上限及超額收費規則。</li>
  <li><strong>私隱與企業合規（10%）</strong>：是否有清晰的「數據不作訓練」選項、PDPO／DPA 支援及資料落地透明度。</li>
</ul>
<p>例如 <strong>Google AI Plus (★ 4.7)</strong>：性價比近滿分（US$4.99 附送 400 GB 儲存）、香港免 VPN 全面支援、但因不含旗艦模型及 Context 限 128K 而扣減部分模型分。</p>
<h2>營運透明與合作</h2>
<p>歡迎查閱我們的 <a href="./verify.html">資料核實流程</a>、<a href="./disclosure.html">聯盟行銷披露聲明</a> 及 <a href="./partners.html">供應商／合作夥伴合作頁</a>。</p>`
      },
      en: {
        title: 'About Us — AITokenMet',
        html: `<h1>About AITokenMet & Rating Formula</h1>
<p><strong>Last Updated: December 24, 2026</strong></p>
<p><strong>AITokenMet</strong> is operated by <strong>SolveFC Consultancy Limited</strong>, an independent Hong Kong consulting and digital compliance practice helping individuals, students, developers, and SMEs compare AI subscriptions and API token rates. Contact: <code>contact@aitokenmet.com</code>.</p>
<h2>How Our “★ 5.0” Score Is Calculated</h2>
<p>Every star rating (such as <code>★ 4.7</code>) uses a transparent weighted formula out of 5.0 — never influenced by referral commissions:</p>
<ul>
  <li><strong>Value for Money (30%)</strong>: Effective cost, annual savings, and bundled storage or perks versus peers.</li>
  <li><strong>HK Accessibility & Stability (25%)</strong>: Direct VPN-free signup, usage, and HK card billing (VPN-only plans score lower).</li>
  <li><strong>Model Capability & Context (25%)</strong>: Flagship quality, context window, coding, and multimodal strength.</li>
  <li><strong>Quota & Terms Transparency (10%)</strong>: Clear disclosure of rate limits, rolling caps, and overage billing.</li>
  <li><strong>Privacy & Compliance (10%)</strong>: Zero-training options, DPA availability, and data residency clarity.</li>
</ul>
<p>Example: <strong>Google AI Plus (★ 4.7)</strong> scores very high on value (US$4.99 incl. 400 GB storage) and HK VPN-free support, slightly lower on capability since flagship Neon/Carbon models require Pro.</p>
<h2>Transparency & Partnerships</h2>
<p>Read our <a href="./verify.html">Verification Process</a>, <a href="./disclosure.html">Affiliate Disclosure</a>, and <a href="./partners.html">Vendor & Partner Page</a>.</p>`
      }
    },
    disclosure: {
      'zh-HK': {
        title: '聯盟行銷披露聲明 — AITokenMet',
        html: `<h1>聯盟行銷及商業合作披露聲明</h1>
<p><strong>最後更新日期：2026 年 12 月 24 日</strong></p>
<p><strong>營運者：</strong>AITokenMet（由 SolveFC Consultancy Limited 營運）｜<strong>聯絡電郵：</strong><code>contact@aitokenmet.com</code></p>
<p>為維持 <strong>AITokenMet</strong> 免費向香港公眾提供最新 AI 格價、API 成本計算機及合規資訊，本網站採用透明的兩階段商業模式：第一階段為聯盟行銷（Affiliate Marketing）及企業轉介（Lead Referral）；第二階段為與授權雲端夥伴合作的企業導入及顧問方案。</p>
<h2>三類商業連結標籤定義</h2>
<ul>
  <li><strong>官方連結</strong>：直接連往供應商官方網站定價頁或支援頁，不包含任何追蹤佣金參數。</li>
  <li><strong>合作連結</strong>：可能包含聯盟追蹤碼（如 impact.com、PartnerStack、CJ Affiliate）。每個合作按鈕旁均會標示：「這是合作連結；你支付的官方價格不變，我們可能收到介紹佣金。」</li>
  <li><strong>企業轉介</strong>：你主動提交 B2B 查詢並勾選同意轉交後，我們可能協助轉介予香港授權雲端／軟件代理並收取介紹費。</li>
</ul>
<h2>佣金類型與 Cookie 追蹤期限</h2>
<ul>
  <li><strong>佣金類型</strong>：包括首次訂閱分潤（CPS）、合資格企業查詢轉介費（CPL）或企業雲端合約議定介紹費。</li>
  <li><strong>Cookie 追蹤期限</strong>：視乎各供應商聯盟計劃規定，一般為 <strong>7 至 90 日</strong>；點擊後若於該期間內在官方頁完成合資格購買，我們可能獲計佣金。</li>
  <li><strong>零額外費用</strong>：你支付的官方價格絕不會因合作連結而增加，部分合作計劃更可能附專屬優惠。</li>
</ul>
<h2>推薦排序獨立原則</h2>
<ul>
  <li>AITokenMet <strong>不出售排名位置</strong>。智能配對 Top 3 完全根據你選擇的用途匹配度、預算區間及香港免 VPN 條件加權計算。</li>
  <li>沒有提供聯盟佣金的 AI 供應商（包括主要美國模型與免費開源工具）同樣如實收錄及參與評分比較。</li>
</ul>`
      },
      en: {
        title: 'Affiliate Disclosure — AITokenMet',
        html: `<h1>Affiliate & Commercial Partnership Disclosure</h1>
<p><strong>Last Updated: December 24, 2026</strong></p>
<p><strong>Operator:</strong> AITokenMet (operated by SolveFC Consultancy Limited) | <strong>Contact:</strong> <code>contact@aitokenmet.com</code></p>
<p>To keep <strong>AITokenMet</strong> free for Hong Kong users, we use a transparent two-stage model: (1) affiliate marketing and lead referrals, and (2) enterprise implementation partnerships with authorized cloud vendors.</p>
<h2>Three Link Badge Definitions</h2>
<ul>
  <li><strong>Official Link</strong>: Goes straight to the vendor’s official pricing or support page with zero referral commission.</li>
  <li><strong>Partner Link</strong>: Contains an affiliate tracking parameter (e.g., impact.com, PartnerStack, CJ Affiliate). Beside every partner CTA we display: “Partner link: you pay the exact official price; we may earn a referral commission.”</li>
  <li><strong>Business Referral</strong>: Only when you voluntarily submit a B2B quote form and opt in to partner transfer may we refer your inquiry to an authorized Hong Kong partner.</li>
</ul>
<h2>Commission Types & Tracking Cookie Window</h2>
<ul>
  <li><strong>Commission Types</strong>: Cost-per-sale (CPS) subscription commissions, qualified lead referral fees (CPL), or contracted enterprise referral fees.</li>
  <li><strong>Cookie Window</strong>: Typically <strong>7 to 90 days</strong> depending on each vendor’s affiliate program terms.</li>
  <li><strong>Zero Extra Cost</strong>: Official list prices never increase when using a partner link.</li>
</ul>
<h2>Ranking Independence Policy</h2>
<ul>
  <li>AITokenMet <strong>does not sell rankings</strong>. Top-3 recommendations are weighted strictly by your selected use cases, budget, and Hong Kong access requirements.</li>
  <li>Providers without affiliate programs (including major US models and free open-weight tools) are listed and scored identically.</li>
</ul>`
      }
    },
    security: {
      'zh-HK': {
        title: '企業合規與安全聲明 — AITokenMet',
        html: `<h1>企業合規、資安透明度與零留存聲明</h1>
<p><strong>最後更新日期：2026 年 12 月 24 日</strong></p>
<p><strong>營運主體：</strong>AITokenMet（由香港獨立顧問與數碼合規團隊 <strong>SolveFC Consultancy Limited</strong> 營運）｜<strong>聯絡電郵：</strong><code>contact@aitokenmet.com</code>（香港商業登記及正式報價合約文件於企業查詢確認後提供）。</p>
<h2>1. 零留存 (Zero Data Retention) 與 API 數據鏈路承諾</h2>
<ul>
  <li>在現階段比較與導流服務中，<strong>AITokenMet 絕不代理、攔截、記錄或儲存任何客戶的 API Key、Prompt 或模型回應內容</strong>。</li>
  <li>所有訂閱與 API 購買連結（含 <code>/go/:id</code> 統計轉址）均直接導向官方供應商、主要雲端平台（Azure / AWS / GCP / 阿里雲 / BytePlus）或經公開披露之合規合作平台，你的流量直連上游供應商。</li>
</ul>
<h2>2. 如何查核官方雲端合作夥伴資質？</h2>
<p>香港市場充斥未授權灰色 API 中轉站。企業簽約前，建議直接透過以下官方目錄核實代理商或平台資格：</p>
<ul>
  <li><strong>Microsoft Azure OpenAI</strong>：查閱 Microsoft Partner Directory 及確認 Microsoft 商業數據保障條款。</li>
  <li><strong>AWS Bedrock</strong>：透過 AWS Partner Finder 核實資質並確認所選部署區域（如東京／新加坡）。</li>
  <li><strong>Google Cloud Vertex AI</strong>：透過 Google Cloud Partner Directory 核實及查閱資料落地（Data Residency）設定。</li>
</ul>
<h2>3. 我們堅決不做的事</h2>
<ul>
  <li>不販售來歷不明的共享帳號、逆向工程接口或違反供應商服務條款之黑卡代充。</li>
  <li>不要求企業在比較階段上傳機密業務數據或正式 API Key。</li>
</ul>
<p>如貴公司需要簽署保密協議（NDA）或查詢香港合規 API 部署評估，請前往 <a href="./enterprise-api.html">企業 API / Token 採購頁</a> 或電郵至 <code>contact@aitokenmet.com</code>。</p>`
      },
      en: {
        title: 'Security & Compliance — AITokenMet',
        html: `<h1>Enterprise Security, Compliance & Zero Data Retention</h1>
<p><strong>Last Updated: December 24, 2026</strong></p>
<p><strong>Operator:</strong> AITokenMet (operated by <strong>SolveFC Consultancy Limited</strong>, Hong Kong) | <strong>Contact:</strong> <code>contact@aitokenmet.com</code> (Hong Kong BR and formal contract documentation available upon qualified B2B engagement).</p>
<h2>1. Zero Data Retention (ZDR) & API Data Path</h2>
<ul>
  <li><strong>AITokenMet never proxies, intercepts, logs, or stores customer API keys, prompts, or model completions.</strong></li>
  <li>All outbound links (including <code>/go/:id</code> click-tracking redirects) send traffic directly to official vendors, hyperscalers (Azure, AWS, GCP, Alibaba Cloud, BytePlus), or disclosed authorized platforms.</li>
</ul>
<h2>2. Verifying Official Cloud Partners</h2>
<p>To avoid grey-market API relays, Hong Kong enterprises should verify partner credentials directly via:</p>
<ul>
  <li><strong>Microsoft Azure OpenAI</strong>: Microsoft Partner Directory & commercial data-boundary terms.</li>
  <li><strong>AWS Bedrock</strong>: AWS Partner Finder & deployed region selection (e.g., Tokyo / Singapore).</li>
  <li><strong>Google Cloud Vertex AI</strong>: Google Cloud Partner Directory & Data Residency settings.</li>
</ul>
<h2>3. What We Never Do</h2>
<ul>
  <li>We do not sell shared consumer accounts, reverse-engineered endpoints, or ToS-violating top-ups.</li>
  <li>We never ask for production API keys or confidential prompts during comparison.</li>
</ul>
<p>Visit our <a href="./enterprise-api.html">Enterprise API / Token Procurement page</a> or email <code>contact@aitokenmet.com</code> for NDA or compliance consultations.</p>`
      }
    },
    verify: {
      'zh-HK': {
        title: '我們如何核實資料 — AITokenMet',
        html: `<h1>我們如何核實資料與維護準確性</h1>
<p><strong>最後更新日期：2026 年 12 月 24 日 · 資料版本：2026.12.24</strong></p>
<p>AITokenMet 致力為香港個人用戶、學生、開發者及企業提供可驗證、可追溯的 AI 定價與地區支援資訊。</p>
<h2>1. 核實頻率</h2>
<ul>
  <li><strong>自動化快照監測</strong>：系統每日香港時間上午 09:15 自動比對 <code>data.json</code> 定價快照，記錄所有降價、促銷與政策變更並寫入「價格變動紀錄」。</li>
  <li><strong>人工複核</strong>：主力月費與 Top 17 API 單價每週至少複核一次；遇重大模型發布或官方加價／減價公告時於 24 小時內更新。</li>
</ul>
<h2>2. 資料來源優先次序</h2>
<ol>
  <li><strong>第一優先</strong>：供應商官方定價頁（Pricing Page）及 API 官方文檔。</li>
  <li><strong>第二優先</strong>：供應商官方支援地區名單（Supported Countries / Regions）及服務條款。</li>
  <li><strong>第三優先</strong>：官方公告網誌、授權香港代理公開報價與社群實測回報（僅作輔助標記，不單獨推翻官方條款）。</li>
</ol>
<h2>3. 香港可用性 5 維度測試</h2>
<p>我們不會只用單一「可用／不可用」標籤，而是分別記錄 5 個層面：<strong>註冊、付款、網頁／App、Developer API、企業雲端（如 Azure OpenAI / Vertex AI / 阿里雲香港）</strong>，並標示「支援／受限／不支援」及官方支援頁連結。</p>
<h2>4. 禁止付費改排名承諾</h2>
<p>任何供應商或授權代理均<strong>無法透過付費、贊助或提高佣金比率</strong>改變 Top 3 智能配對排序或隱瞞香港連線限制。</p>
<h2>5. 修正時間與讀者報錯</h2>
<p>如發現任何定價過期、優惠碼失效或香港連線狀態改變，請電郵至 <code>contact@aitokenmet.com</code>（主旨註明模型名稱及官方連結），我們一般於 <strong>24 小時內</strong> 複核並修正；你亦可在每張方案卡底部的「香港實測回報」一鍵投票反映最新情況。</p>`
      },
      en: {
        title: 'How We Verify Data — AITokenMet',
        html: `<h1>How We Verify Data & Editorial Process</h1>
<p><strong>Last Updated: December 24, 2026 · Data Version: 2026.12.24</strong></p>
<p>AITokenMet aims to give Hong Kong individuals, students, developers, and enterprises verifiable, traceable AI pricing and regional access data.</p>
<h2>1. Verification Cadence</h2>
<ul>
  <li><strong>Automated Daily Diffs</strong>: Every day at 09:15 HKT, our backend diffs pricing snapshots and logs changes into the public Price Changelog.</li>
  <li><strong>Manual Review</strong>: Core monthly plans and all 17 API rates are reviewed at least weekly, and within 24 hours of major vendor announcements.</li>
</ul>
<h2>2. Source Priority Hierarchy</h2>
<ol>
  <li><strong>Tier 1</strong>: Official vendor pricing pages and API documentation.</li>
  <li><strong>Tier 2</strong>: Official supported-countries lists and regional terms of service.</li>
  <li><strong>Tier 3</strong>: Official announcements, authorized HK partner quotes, and community reports (cross-referenced, never overriding official terms alone).</li>
</ol>
<h2>3. Five-Scope HK Availability Checks</h2>
<p>Rather than a single vague tag, we track five distinct surfaces: <strong>Signup, Payment, Web/App, Developer API, and Enterprise Cloud (Azure OpenAI / Vertex AI / Alibaba Cloud HK)</strong>, paired with official support links.</p>
<h2>4. Strict No-Paid-Ranking Policy</h2>
<p>No vendor or partner can <strong>pay to improve ranking</strong>, hide Hong Kong restrictions, or alter Top-3 matching weights.</p>
<h2>5. Correction Turnaround & Reporting Errors</h2>
<p>Spotted an outdated price or policy change? Email <code>contact@aitokenmet.com</code> with the model name and official URL — we review and fix verified corrections within <strong>24 hours</strong>. You can also submit instant feedback on any card’s HK Community Reports bar.</p>`
      }
    },
    privacy: {
      'zh-HK': {
        title: '私隱政策 — AITokenMet',
        html: `<h1>私隱政策聲明 (PDPO)</h1>
<p><strong>最後更新日期：2026 年 12 月 24 日</strong></p>
<p><strong>資料控制者：</strong>AITokenMet（由 SolveFC Consultancy Limited 營運）｜<strong>聯絡電郵：</strong><code>contact@aitokenmet.com</code></p>
<p>AITokenMet 致力遵守香港《個人資料（私隱）條例》（第 486 章，PDPO）保障訪客個人資料。</p>
<h2>1. 我們收集哪些資料與用途？</h2>
<ul>
  <li><strong>優惠及減價通知訂閱</strong>：當你主動剔選同意並提交訂閱表單時，我們收集你的電郵地址、追蹤平台、通知類型及語言偏好，僅用於發送個人化價格變動摘要。</li>
  <li><strong>企業報價表單 (B2B)</strong>：僅在你主動提交並同意私隱政策時收集公司名稱、聯絡人、電郵、人數、預算及合規需求。<strong>除非你額外勾選「同意轉交香港授權合作夥伴」</strong>，否則資料僅由 SolveFC Consultancy Limited 直接跟進回覆。</li>
  <li><strong>無 Cookie 匿名流量與漏斗統計</strong>：本網不使用第三方廣告追蹤 Cookie；我們僅透過自家 Cloudflare Worker 記錄匿名化事件（頁面路徑、按鈕類型、UTM 來源及每日雜湊 IP），用於改善內容與統計流量（如瀏覽器啟用 Do Not Track 則會略過瀏覽統計）。</li>
</ul>
<h2>2. 第三方資料處理者</h2>
<ul>
  <li><strong>GitHub Pages</strong>：靜態網頁託管服務。</li>
  <li><strong>Cloudflare Workers &amp; D1 (APAC/HKG)</strong>：表單接收、資料庫儲存、轉址統計及每日快照監測。</li>
  <li><strong>Brevo</strong>：寄送優惠通知歡迎信、降價摘要及企業查詢確認信。</li>
</ul>
<h2>3. 資料保存期與一鍵退訂</h2>
<ul>
  <li><strong>優惠通知電郵</strong>：保存至你退訂為止。每封通知電郵底部均附獨立<strong>一鍵退訂連結</strong>，點擊後會即時停止發信並同步更新至 Brevo 黑名單。</li>
  <li><strong>企業查詢記錄</strong>：自最後聯絡日起保存最多 <strong>24 個月</strong>，以作報價跟進及合規稽核。</li>
  <li><strong>匿名統計與每日 IP 雜湊</strong>：僅用於彙總統計，不還原真實 IP。</li>
</ul>
<h2>4. 查閱、更正及刪除權利</h2>
<p>你可隨時電郵至 <code>contact@aitokenmet.com</code> 要求查閱、更正或刪除你的個人資料，我們一般於 7 個工作天內處理。</p>`
      },
      en: {
        title: 'Privacy Policy — AITokenMet',
        html: `<h1>Privacy Policy (PDPO)</h1>
<p><strong>Last Updated: December 24, 2026</strong></p>
<p><strong>Data Controller:</strong> AITokenMet (operated by SolveFC Consultancy Limited) | <strong>Contact:</strong> <code>contact@aitokenmet.com</code></p>
<p>AITokenMet complies with Hong Kong’s Personal Data (Privacy) Ordinance (Cap. 486, PDPO).</p>
<h2>1. Data We Collect & Purpose</h2>
<ul>
  <li><strong>Price Alert Subscriptions</strong>: When you consent and subscribe, we store your email, tracked platforms, alert types, and language solely to send personalized price-drop digests.</li>
  <li><strong>Business Quote Forms (B2B)</strong>: We collect company, contact, work email, team size, budget, and compliance needs only upon submission. <strong>Unless you separately opt in to partner transfer</strong>, inquiries are handled strictly by SolveFC Consultancy Limited.</li>
  <li><strong>Cookieless Anonymous Analytics</strong>: We do not use cross-site advertising cookies. Our Cloudflare Worker logs anonymous funnel events (page path, action type, UTM source, and daily-salted IP hash). Requests with Do Not Track enabled skip pageview logging.</li>
</ul>
<h2>2. Third-Party Processors</h2>
<ul>
  <li><strong>GitHub Pages</strong>: Static site hosting.</li>
  <li><strong>Cloudflare Workers &amp; D1 (APAC/HKG)</strong>: Form API, database storage, click redirects, and daily diff monitoring.</li>
  <li><strong>Brevo</strong>: Transactional and price-alert email delivery.</li>
</ul>
<h2>3. Retention & One-Click Unsubscribe</h2>
<ul>
  <li><strong>Alert Subscribers</strong>: Retained until you unsubscribe via the unique one-click link in every email (immediately suppresses sends and syncs to Brevo blocklist).</li>
  <li><strong>B2B Leads</strong>: Retained up to <strong>24 months</strong> after last contact for quote follow-up and audit purposes.</li>
</ul>
<h2>4. Access, Correction & Deletion</h2>
<p>Email <code>contact@aitokenmet.com</code> anytime to access, update, or erase your personal data (typically processed within 7 business days).</p>`
      }
    },
  };

  function initLegalPageI18n(pageKey) {
    const def = LEGAL_PAGES[pageKey];
    if (!def) return;

    function apply(lang) {
      const t = getUI(lang);
      document.documentElement.lang = t.htmlLang;
      let page = def[lang === 'en' ? 'en' : 'zh-HK'];
      let title = page.title;
      let html = page.html;
      if (lang === 'zh-CN') {
        title = toZhCN(title);
        html = toZhCN(html);
      }
      document.title = title;
      setSelText('.brand-sub', t.brandSub);
      const article = document.querySelector('.legal-page');
      if (article) article.innerHTML = html;
      const langQuery = lang === 'zh-HK' ? '' : '?lang=' + encodeURIComponent(lang);
      const backBtn = document.querySelector('.topbar-inner > a.btn');
      if (backBtn) {
        backBtn.href = './index.html' + langQuery;
        backBtn.textContent = t.backHome;
      }
      const brandLink = document.querySelector('.topbar-inner > a.brand');
      if (brandLink) brandLink.href = './index.html' + langQuery;
      ['zh-HK', 'zh-CN', 'en'].forEach(l => {
        const b = document.getElementById('lang-' + l.toLowerCase());
        if (b) b.classList.toggle('active', l === lang);
      });
    }

    const params = new URLSearchParams(window.location.search);
    let stored = 'zh-HK';
    try { stored = localStorage.getItem('aitokenmet_lang') || 'zh-HK'; } catch (_) {}
    const initial = normalizeLang(params.get('lang') || stored);

    ['zh-HK', 'zh-CN', 'en'].forEach(l => {
      const btn = document.getElementById('lang-' + l.toLowerCase());
      if (btn) {
        btn.addEventListener('click', () => {
          try { localStorage.setItem('aitokenmet_lang', l); } catch (_) {}
          const u = new URL(window.location.href);
          if (l === 'zh-HK') u.searchParams.delete('lang');
          else u.searchParams.set('lang', l);
          window.history.replaceState(null, '', u.pathname + u.search + u.hash);
          apply(l);
        });
      }
    });

    apply(initial);
  }

  window.AITOKENMET_I18N = {
    SUPPORTED_LANGS,
    normalizeLang,
    toZhCN,
    getUI,
    localizePlan,
    localizeApiModel,
    localizePromo,
    localizeChangelogItem,
    getLocalizedHkStatus,
    applyStaticTranslations,
    initLegalPageI18n,
    PLANS_EN,
    API_MODELS_EN,
    PROMOS_EN,
    CHANGELOG_EN
  };
})();
