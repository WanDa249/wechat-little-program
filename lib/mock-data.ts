// 组织类型
export interface Organization {
  id: string
  name: string
  avatar: string
  description: string
}

// 活动评价类型
export interface ActivityReview {
  id: string
  userName: string
  userAvatar: string
  rating: number
  content: string
  time: string
}

export interface ActivityTimelineItem {
  time: string
  content: string
}

// 活动类型
export interface Activity {
  id: string
  title: string
  cover: string
  category: string
  location: string
  latitude: number
  longitude: number
  date: string
  time: string
  participants: number
  maxParticipants: number
  organizer: {
    id: string
    name: string
    avatar: string
  }
  organization: Organization
  tags: string[]
  description: string
  estimatedDuration?: string
  timeline?: ActivityTimelineItem[]
  rules?: string[]
  isHot?: boolean
  isNew?: boolean
  distance?: number // 距离（米）
  zone?: string // 校园区域
  reviews?: ActivityReview[]
}

// 用户类型
export interface User {
  id: string
  name: string
  avatar: string
  level: number
  points: number
  badges: string[]
  joinedActivities: number
  publishedActivities: number
  followers: number
  following: number
  followingOrganizations: string[] // 关注的官方账号ID
  followingOrganizers: string[] // 兼容旧字段
}

// 消息类型
export interface Message {
  id: string
  type: "system" | "registration" | "interaction" | "review"
  title: string
  content: string
  time: string
  read: boolean
  activityId?: string
}

export interface PublishedActivityMeta {
  activityId: string
  status: "pending" | "published" | "draft"
  views: number
  comments: number
}

export interface PublishHistoryRecord {
  id: string
  activityId: string
  status: "draft" | "pending" | "approved" | "rejected"
  submitTime: string
  feedback?: string
}

export interface SubmissionOrganizerProfile {
  name: string
  college: string
  studentId: string
  phone: string
}

export interface AuditSubmissionRecord {
  activityId: string
  submitTime: string
  submittedToOrganizationId: string
  submittedToOrganizationName: string
  proposalFile: string
  submitter: SubmissionOrganizerProfile & {
    avatar: string
    role: string
    bio: string
  }
  coOrganizers: SubmissionOrganizerProfile[]
}

export const DEMO_PENDING_AUDIT_ACTIVITY_ID = "fake-B106"
export const AUDIT_APPROVED_STORAGE_KEY = "auditApprovedActivityIds"

// 我的活动类型（日历用）
export interface MyActivity {
  id: string
  activityId: string
  title: string
  date: string
  time: string
  location: string
  status: "upcoming" | "ongoing" | "completed"
  daysUntil?: number
}

// 校园区域
export const schoolZones = [
  { id: "teaching", name: "教学楼区" },
  { id: "student-center", name: "学生活动中心" },
  { id: "dormitory", name: "宿舍区" },
  { id: "sports", name: "体育场馆" },
  { id: "art-center", name: "浪艺场地" },
  { id: "other", name: "其他" }
]

// 模拟组织数据
export const mockOrganizations: Organization[] = [
  {
    id: "org-1",
    name: "校学生会",
    avatar: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=100&h=100&fit=crop",
    description: "学生会官方账号，负责校园文化活动"
  },
  {
    id: "org-2",
    name: "校团委",
    avatar: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=100&h=100&fit=crop",
    description: "共青团委员会，组织团学活动"
  },
  {
    id: "org-3",
    name: "社团联合会",
    avatar: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=100&h=100&fit=crop",
    description: "社团管理与活动审批"
  },
  {
    id: "org-4",
    name: "创新创业学院",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
    description: "创业指导与项目孵化"
  }
]

// 真实校园活动数据（从学校文档中提取）
export const mockActivities: Activity[] = [
  {
    id: "real-A001",
    title: '“笔”下生花 “记”微成著 “我最心仪的笔记”评选大赛暨21天笔记打卡挑战启动！（文末有大奖！）',
    cover: "/pic/extracted/posters/A001.png",
    category: "学术讲座",
    location: "",
    latitude: 30.271,
    longitude: 120.153,
    date: "2026-04-05",
    time: "09:00",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A001",
      name: "华中科技大学新闻学院",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A001",
      name: "华中科技大学新闻学院",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["学术讲座", "笔记", "挑战"],
    description: `当笔尖吻过纸页，时光便有了形状；当墨痕晕开思绪，青春便有了分量。华中科技大学新闻学院以“笔”下生花、“记”微成著为主题，举办第三届“我最心仪的笔记”评选大赛暨21天笔记打卡挑战，希望通过优秀笔记展示与连续打卡两条赛道，鼓励同学们在学习中沉淀方法、在记录中梳理知识、在坚持中形成习惯。

  活动从4月5日持续到4月25日。赛道1面向全校学生征集“我最心仪的一篇笔记”，要求作品贴合学院专业特色，形式可以是专业课程笔记、实验笔记、读书笔记等；作品介绍需包含笔记内容简介、做笔记的方法以及坚持做笔记的心得感悟，字数控制在120-150字。赛道2则是21天连续打卡挑战，鼓励围绕特定专业科目持续提交笔记，每日都要注明当天日期，并按“第X天笔记打卡-新闻与信息传播学院-姓名-学号”的规则命名后提交。

  参赛作品需为 JPG 或 PNG 格式，电子笔记可以直接导出为图片，纸质笔记可拍摄或扫描成电子档，鼓励内容准确、条理清晰、原创真实，视觉呈现整洁美观，可适当结合图表、思维导图等形式。活动由华为提供支持，校级“最美笔记”可获得华为产品和 open day 入场券，21天打卡完成后也会按7天、14天、21天发放阶段奖励，并有机会抽取 open day 入场券。`,
    timeline: [
      { time: "4月5日—4月25日", content: "“我最心仪的一篇笔记”评选作品征集" },
      { time: "4月5日—4月25日", content: "“21天笔记打卡”每日提交" },
      { time: "完成7天/14天/21天", content: "领取对应奖励并参与阶段抽奖" }
    ],
    rules: [
      "参评笔记需为我校就读期间作品，贴合学院专业特色，内容准确、条理清晰、原创真实。",
      "作品介绍需包含笔记内容简介、做笔记的方法和坚持做笔记的心得感悟，字数控制在120-150字。",
      "作品格式为JPG或PNG，电子笔记可直接导出为图片，纸质笔记可拍摄或扫描为电子档。",
      "21天打卡需围绕特定专业科目进行连续提交，并在笔记中注明当天日期。"
    ],
    zone: "teaching",
    isHot: false,
    isNew: false
  },
  {
    id: "real-A002",
    title: "青春逐梦，亮剑争锋：第十四届“求是杯”复赛邀你见证！",
    cover: "/pic/extracted/posters/A002.png",
    category: "竞赛活动",
    location: "华中科技大学游泳馆三楼",
    latitude: 30.274,
    longitude: 120.153,
    date: "2026-04-06",
    time: "09:00",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A002",
      name: "华中大理想青年",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A002",
      name: "华中大理想青年",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["竞赛活动", "求是杯"],
    description: `第十四届“求是杯”大学生创业计划竞赛复赛正式开启，青春逐梦与亮剑争锋在华科校园里再次相遇。作为“挑战杯”竞赛的校内选拔赛，本次复赛同步联动“π动未来·青创汇”青年科技成果转化交流会和高中生科技探索开放日，把竞赛展示、成果转化与科创启蒙串联成一条完整的科创体验链。

  活动介绍里明确提到，第十五届“挑战杯”中国大学生创业计划竞赛由共青团中央、教育部、人社部、中国科协、中国社会科学院、中国工程院、全国学联、辽宁省人民政府等单位共同主办，最终决赛将在大连理工大学举行。华中科技大学在上届竞赛中获得金奖6项、银奖2项、铜奖5项，金奖总数位列全国第四，捧得“优胜杯”。“求是杯”经过院系推荐、文本评审等环节后，将有200余件作品入围展示答辩，并在复赛期间同步开展相关交流与开放活动。`,
    timeline: [
      { time: "4月11日", content: "校赛布置、推文预热、设备调试与流程彩排" },
      { time: "4月12日", content: "校赛开幕、作品终审、专家评审会" },
      { time: "同步开展", content: "青年科技成果转化对接会与高中生科技探索开放日" }
    ],
    rules: [
      "“求是杯”竞赛是“挑战杯”竞赛的校内选拔赛。",
      "活动地点为华中科技大学游泳馆三楼。",
      "校赛布置、设备调试和流程彩排安排在4月11日，开幕式与作品终审安排在4月12日。"
    ],
    zone: "sports",
    isHot: false,
    isNew: false
  },
  {
    id: "real-A003",
    title: "全院师生看过来！“智启新厦·影绘宏图”摄影大赛正式启动",
    cover: "/pic/extracted/posters/A003.png",
    category: "文化艺术",
    location: "",
    latitude: 30.271,
    longitude: 120.153,
    date: "2026-04-04",
    time: "09:00",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A003",
      name: "HUST人工智能与自动化学院",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A003",
      name: "HUST人工智能与自动化学院",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["文化艺术", "摄影"],
    description: `“智启新厦·影绘宏图”摄影大赛面向全院师生和校友展开，以镜头为媒，捕捉校园生活、教学科研、师生情谊、校园风光以及新楼气象中的光影之美。活动希望通过影像记录奋斗瞬间、温暖片段、成长印记与环境变迁，把学院师生与校友的智慧、担当、热爱与坚守一同呈现出来。

  大赛分教工组、学生组、校友组三个组别，既可个人参赛，也可组队参赛，组队人数不超过3人。作品提交时间为即日起至5月8日24:00，逾期不再接收。作品需统一发送至指定邮箱，教工组、学生组、校友组分别对应不同投递邮箱，邮件主题需按“摄影大赛-组别-姓名/团队名称-联系方式”的格式填写。邮件附件除了参赛作品原图，还必须附上作品说明，说明里要写清作品标题、拍摄时间、拍摄地点以及100字以内的简短文案，阐述作品背后的故事或创作思路。

  大赛明确要求参赛作品不得添加水印，严禁重复提交，若多次提交以最后一次为准。最终评奖按教工组、学生组、校友组分别设置一等奖、二等奖、三等奖和优秀奖，优秀作品还会在学院官网、公众号和学院新大楼展示墙等平台展示。`,
    timeline: [
      { time: "即日起至5月8日24:00", content: "作品提交，逾期不再接收" },
      { time: "提交时", content: "统一发送原图及作品说明至指定邮箱" },
      { time: "评审后", content: "优秀作品在学院官网、公众号和学院新大楼展示墙展示" }
    ],
    rules: [
      "参赛对象为学院全体教工、全体在读学生和毕业校友，可个人参赛，也可组队参赛，组队人数不超过3人。",
      "参赛作品需为原图，不添加水印。",
      "作品说明需注明作品标题、拍摄时间、拍摄地点和100字以内的简短文案。",
      "严禁重复提交作品，若多次提交，以最后一次提交为准。"
    ],
    zone: "teaching",
    isHot: false,
    isNew: false
  },
  {
    id: "real-A004",
    title: "校园文化节丨校园十大歌手初赛来袭：声跃山海，音你而来",
    cover: "/pic/extracted/posters/A004.png",
    category: "音乐演出",
    location: "韵苑活动中心多功能展演厅",
    latitude: 30.274,
    longitude: 120.152,
    date: "2026-03-29",
    time: "09:00",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A004",
      name: "华中科技大学学生会",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A004",
      name: "华中科技大学学生会",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["音乐演出", "校园文化"],
    description: `以青春为谱，以热爱为歌，校园十大歌手初赛把华科校园的声音力量推到台前。活动分东、西两个赛区展开，东赛区在韵苑活动中心多功能展演厅进行，西赛区在公共管理学院一楼学术报告厅进行，两个赛区分别对应不同的时间安排，现场会由选手依次清唱60秒，曲目自选，也可自带乐器伴奏。

  赛制说明里写得很清楚：30秒后评委可根据演唱情况随时终止选手演唱，打分采用百分制，最终取各赛区前10%的选手与各学院院十大歌手比赛的冠军进入复赛。前期，部分院系已联合举办院十大歌手比赛，各学院十大歌手冠军可不参加校十大歌手比赛初赛，直接参加复赛；如果冠军放弃直通名额，则名额可依次顺延至亚军、季军，或自动作废。活动报名需通过二维码填写信息，报名后还要扫描问卷中二维码加入QQ群获取后续赛事信息，报名截止至3月23日24:00。`,
    timeline: [
      { time: "3月23日24:00", content: "报名截止" },
      { time: "3月29日9:00", content: "东赛区初赛，韵苑活动中心多功能展演厅" },
      { time: "3月29日14:00", content: "西赛区初赛，公共管理学院一楼学术报告厅" },
      { time: "4月", content: "复赛举行，决赛安排另行通知" }
    ],
    rules: [
      "选手依次清唱60秒，曲目自选，可自带乐器进行伴奏。",
      "30秒后评委可根据演唱情况随时终止选手演唱。",
      "打分采取百分制，东、西赛区前10%的选手与各学院院十大歌手比赛冠军进入复赛。"
    ],
    zone: "student-center",
    isHot: false,
    isNew: false
  },
  {
    id: "real-A005",
    title: "玉兰花开时，来华科大共赴一场春天的文化雅集！",
    cover: "/pic/extracted/posters/A005.png",
    category: "文化艺术",
    location: "东九",
    latitude: 30.269,
    longitude: 120.156,
    date: "2026-03-14",
    time: "09:00",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A005",
      name: "华中科技大学招生办公室",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A005",
      name: "华中科技大学招生办公室",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["文化艺术", "校园"],
    description: `三月的风挟带着或粉或白的玉兰花瓣，吹到了“1037号森林”。华中科技大学第四届“玉兰文化节”暨中华优秀传统文化美育周活动以“玉兰凝香承古脉，修身润德续华章”为主题，融合玉兰清雅风韵与中华优秀传统文化精髓，集中展现华科大美育育人成果和深厚人文底蕴。

  活动现场紧扣“中华优秀传统文化”主题，围绕“六艺八雅”内核，设置了多个沉浸式文化体验摊位，让师生在动手实践中感受传统之美。像“书·古字寻踪”摊位，会让参与者凝神临摹甲骨、金文，在笔墨流转间探寻汉字演变的千年脉络；“花·芷兰佩芳”摊位则通过插花设计，让大家在枝叶搭配、花香浸润中走近香草文化；“画·古纹新现”摊位把传统纹样与当代生活连接起来，让古典审美有了更年轻的表达。

  与此同时，舞台区每半小时准时上演精彩节目展演，古筝、昆曲等多种艺术形式轮番呈现。玉兰花香、传统体验和舞台节目交织在一起，让这场春天的文化雅集既有观赏性，也有参与感。`,
    timeline: [
      { time: "3月14日下午", content: "第四届“玉兰文化节”暨中华优秀传统文化美育周活动举办" },
      { time: "活动期间", content: "“六艺八雅”沉浸式文化体验摊位开放" },
      { time: "活动期间", content: "舞台区每半小时进行节目展演" }
    ],
    rules: [
      "现场围绕“中华优秀传统文化”主题设置多个沉浸式文化体验摊位。",
      "参与者可在“书·古字寻踪”“花·芷兰佩芳”“画·古纹新现”等摊位动手体验。",
      "舞台区将轮番呈现古筝、昆曲等艺术形式。"
    ],
    zone: "teaching",
    isHot: true,
    isNew: false
  },
  {
    id: "real-A006",
    title: "预告 | 华科大戏剧团春季小剧场《无所顾忌》邀请函",
    cover: "/pic/extracted/posters/A006.png",
    category: "音乐演出",
    location: "东十二F302",
    latitude: 30.276,
    longitude: 120.154,
    date: "2026-04-11",
    time: "14:00",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A006",
      name: "华中大美育",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A006",
      name: "华中大美育",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["音乐演出", "戏剧"],
    description: `当“世界是一个巨大的草台班子”被当作真理传诵于人们口中，当理想内心与现实框架发生猛烈碰撞，当心力交瘁与无助愤懑交织，你是否也会感到生活的质感空虚、生活的荒诞不经？《无所顾忌》就是在这样的情绪里展开的，它把一个个微观人生缩影成全世界，也缩影成每一个人习惯又不甘死守的窠臼。

  剧团想表达的不是简单的嘲讽，而是在荒诞中寻求人生意义，在斗争中积极进取。我们清醒着、迷茫着，渴望着，也逃避着；在这段找寻希望的坎坷过程中，不妨短暂地从喧嚣里退避出来，以旁观者的身份看看别人在与生活的激烈 BATTLE 中，是如何胜的、如何败的、如何斗的、如何强的。戏中人物也许纠结拧巴，也许不被喜欢、不被理解，但他们足够有力量、足够疯狂、足够热烈，撑起了一场光怪陆离的荒诞先锋话剧。`,
    estimatedDuration: "约2小时",
    timeline: [
      { time: "2026年4月10日", content: "发布邀请函" },
      { time: "4月11日 14:00", content: "春季小剧场《无所顾忌》正式演出" }
    ],
    rules: [
      "地点为东十二F302。",
      "活动开始时间为4月11日14:00。",
      "本场演出不设门票。"
    ],
    zone: "teaching",
    isHot: false,
    isNew: false
  },
  {
    id: "real-A007",
    title: "预告 | 周末音乐会第5期——长笛浪漫之夜",
    cover: "/pic/extracted/posters/A007.png",
    category: "音乐演出",
    location: "东十二F302音乐智慧教室",
    latitude: 30.276,
    longitude: 120.154,
    date: "2026-04-12",
    time: "19:30",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A007",
      name: "华中大美育",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A007",
      name: "华中大美育",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["音乐演出", "音乐会"],
    description: `「当银笛遇见月光般的琴弦」是这一期周末音乐会给出的浪漫注脚。长笛，是月光下的吟唱，是林间的风语，以澄澈透亮的音色，将温柔与浪漫、静谧与深情化作婉转悠扬的乐音。活动邀请大家在喧嚣之外静心聆听，在悠长旋律里共赴一场长笛浪漫之夜。

  本周日19:30，演出将在东十二F302音乐智慧教室举行，参与方式不设门票。节目单也十分完整，涵盖《威廉·退尔》序曲、《茉莉花》、《魔笛》二重奏、《两只蝴蝶》长笛二重奏、《引子与回旋》、《D大调长笛协奏曲》、《g小调钢琴、长笛与大提琴三重奏, Op.63》、《布宜诺斯艾利斯的四季 春》、《洪湖叙事曲》以及《至少还有你》集体合奏等内容，让长笛、钢琴、大提琴与集体合奏共同构成一场层次丰富的音乐会。`,
    estimatedDuration: "约2小时",
    timeline: [
      { time: "2026年4月9日", content: "发布预告" },
      { time: "2025年4月12日 19:30", content: "东十二F302音乐智慧教室举行长笛浪漫之夜" }
    ],
    rules: [
      "演出地点为东十二F302音乐智慧教室。",
      "演出时间为19:30，参与方式不设门票。",
      "节目单包含独奏、二重奏、三重奏与集体合奏。"
    ],
    zone: "teaching",
    isHot: false,
    isNew: false
  },
  {
    id: "real-A008",
    title: "云端连山海，支教暖童心！“森林云支教”志愿服务团队成员招募中！",
    cover: "/pic/extracted/posters/A008.png",
    category: "志愿公益",
    location: "",
    latitude: 30.271,
    longitude: 120.153,
    date: "2026-03-26",
    time: "09:00",
    participants: 0,
    maxParticipants: 80,
    organizer: {
      id: "org-A008",
      name: "华中大理想青年",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-A008",
      name: "华中大理想青年",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["志愿公益", "支教"],
    description: `一颗爱心，能跨越山海阻隔；一方屏幕，可搭建支教桥梁。华中科技大学“森林云支教”志愿服务队以云端为帆，将陪伴与温暖播撒向万千童心。自2020年起，队伍已顺利开展十二季“一起云支教”品牌活动，先后获评“全国优秀组织高校”“全国优秀宣传高校”“湖北省优秀网络公益项目”等多项荣誉，累计3974名华科大学子化身云端志愿者，陪伴4154名来自西部山区和湖北省内的中小学生一路耕耘、一路收获。

  本次招募的是运行团队成员，面向全校学生开放，涵盖领队、项目组、信息组、宣传组等岗位。活动还专门写明了五大核心板块：一起云讲堂、一起云阅读、一起云科普、一起云运动、一起云成长，分别承载课程辅导、阅读打卡、科学启蒙、运动监督和成长陪伴等任务，同时还有紧扣马年新春和2026年冬奥会的特色主题活动。`,
    timeline: [
      { time: "2026年3月26日", content: "发布招募通知" },
      { time: "2026年4月1日24:00前", content: "提交电子报名表、第二课堂成绩单和可选简历" },
      { time: "后续", content: "资格审查与选拔考核另行通知" }
    ],
    rules: [
      "招募对象为华中科技大学2023级、2024级、2025级全日制本科生，五年制专业可为2022级。",
      "领队报名者需至少参与过一季“一起云支教”活动，且年级不低于本科2024级。",
      "报名邮件需发送至 hustyunzhijiao@163.com，文件和邮件命名为“姓名+志愿岗位”。"
    ],
    zone: "teaching",
    isHot: false,
    isNew: false
  },
  {
    id: "fake-B101",
    title: "春日夜跑打卡计划（一期）",
    cover: "https://images.unsplash.com/photo-1543351611-58f69d7c1781?w=1200&h=800&fit=crop",
    category: "运动健身",
    location: "东操场",
    latitude: 30.275,
    longitude: 120.151,
    date: "2026-04-18",
    time: "19:00",
    participants: 46,
    maxParticipants: 120,
    organizer: {
      id: "org-B101",
      name: "华中大体育部",
      avatar: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-B101",
      name: "华中大体育部",
      avatar: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["运动健身", "夜跑"],
    description: "面向全校学生的夜跑活动，按配速分组，完成签到后可累计校园运动积分。",
    timeline: [
      { time: "18:30", content: "集合签到与分组" },
      { time: "19:00", content: "夜跑正式开始" },
      { time: "20:00", content: "拉伸放松与打卡" }
    ],
    rules: ["请穿着运动装备参与，建议自备水壶。", "夜跑中请听从领跑员指引，注意安全。"],
    zone: "sports",
    isHot: true,
    isNew: true
  },
  {
    id: "fake-B102",
    title: "创新创业路演工作坊",
    cover: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=1200&h=800&fit=crop",
    category: "竞赛活动",
    location: "启明学院A201",
    latitude: 30.272,
    longitude: 120.154,
    date: "2026-04-21",
    time: "14:30",
    participants: 38,
    maxParticipants: 80,
    organizer: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["竞赛活动", "路演"],
    description: "聚焦项目路演表达与答辩技巧，含导师点评和模拟路演环节。",
    timeline: [
      { time: "14:30", content: "开场与案例拆解" },
      { time: "15:10", content: "路演结构训练" },
      { time: "16:00", content: "分组模拟与点评" }
    ],
    rules: ["报名时请提交项目简介（100字以内）。", "现场将按报名顺序安排模拟路演。"],
    zone: "teaching",
    isHot: false,
    isNew: true
  },
  {
    id: "fake-B103",
    title: "心理减压手作工坊",
    cover: "https://images.unsplash.com/photo-1452860606245-08befc0ff44b?w=1200&h=800&fit=crop",
    category: "文化艺术",
    location: "学生活动中心301",
    latitude: 30.274,
    longitude: 120.152,
    date: "2026-04-26",
    time: "15:00",
    participants: 22,
    maxParticipants: 40,
    organizer: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["文化艺术", "手作"],
    description: "通过轻手作和呼吸练习帮助同学缓解学业压力，提升情绪管理能力。",
    timeline: [
      { time: "15:00", content: "暖场与状态测评" },
      { time: "15:20", content: "手作疗愈环节" },
      { time: "16:20", content: "分享与收束" }
    ],
    rules: ["本活动需提前预约，名额有限。", "请准时到场，开场后15分钟停止入场。"],
    zone: "student-center",
    isHot: false,
    isNew: true
  },
  {
    id: "fake-B104",
    title: "校园露天电影夜《海上钢琴师》",
    cover: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1200&h=800&fit=crop",
    category: "电影放映",
    location: "青年广场草坪",
    latitude: 30.273,
    longitude: 120.151,
    date: "2026-04-19",
    time: "20:00",
    participants: 120,
    maxParticipants: 240,
    organizer: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1515169067868-5387ec356754?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1515169067868-5387ec356754?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["电影放映", "校园夜场"],
    description: "露天草坪电影夜，现场提供简易坐垫区与互动抽奖。",
    timeline: [
      { time: "19:30", content: "入场签到" },
      { time: "20:00", content: "影片放映" },
      { time: "22:05", content: "散场与合影" }
    ],
    rules: ["如遇雨天将顺延，具体时间在消息中心通知。", "请保持观影秩序，文明离场。"],
    zone: "student-center",
    isHot: true,
    isNew: false
  },
  {
    id: "fake-B105",
    title: "社团联合招新说明会",
    cover: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=1200&h=800&fit=crop",
    category: "社团招新",
    location: "大学生活动中心报告厅",
    latitude: 30.274,
    longitude: 120.153,
    date: "2026-05-02",
    time: "10:00",
    participants: 68,
    maxParticipants: 180,
    organizer: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-admin",
      name: "管理学院新闻宣传中心",
      avatar: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=100&h=100&fit=crop",
      description: "官方账号"
    },
    tags: ["社团招新", "说明会"],
    description: "集中介绍本学期社团招新流程、面试安排与报名注意事项。",
    zone: "student-center",
    isHot: false,
    isNew: true
  },
  {
    id: "fake-B106",
    title: "志愿服务项目培训营",
    cover: "/pic/extracted/posters/A008.png",
    category: "志愿公益",
    location: "东十二S103",
    latitude: 30.276,
    longitude: 120.155,
    date: "2026-04-28",
    time: "18:40",
    participants: 35,
    maxParticipants: 70,
    organizer: {
      id: "org-volunteer-team",
      name: "管理学院志愿队",
      avatar: "https://images.unsplash.com/photo-1509099836639-18ba1795216d?w=100&h=100&fit=crop"
    },
    organization: {
      id: "org-volunteer-team",
      name: "管理学院志愿队",
      avatar: "https://images.unsplash.com/photo-1509099836639-18ba1795216d?w=100&h=100&fit=crop",
      description: "学生组织"
    },
    tags: ["志愿公益", "培训"],
    description: "面向志愿者骨干的项目培训，包含服务安全、沟通技巧与实操演练。",
    zone: "teaching",
    isHot: false,
    isNew: true
  }
]

// 活动分类
export const activityCategories = [
  { id: "all", name: "全部", icon: "grid" },
  { id: "outdoor", name: "户外运动", icon: "mountain" },
  { id: "business", name: "商业活动", icon: "briefcase" },
  { id: "culture", name: "文化艺术", icon: "palette" },
  { id: "parent-child", name: "亲子活动", icon: "users" },
  { id: "fitness", name: "运动健身", icon: "dumbbell" },
  { id: "social", name: "社交聚会", icon: "message-circle" },
  { id: "lecture", name: "学术讲座", icon: "book-open" },
  { id: "volunteer", name: "志愿公益", icon: "hand-heart" },
  { id: "music", name: "音乐演出", icon: "music-2" },
  { id: "club", name: "社团招新", icon: "badge-plus" },
  { id: "contest", name: "竞赛活动", icon: "medal" },
  { id: "movie", name: "电影放映", icon: "film" },
  { id: "handmade", name: "手作工坊", icon: "scissors" }
]

// 距离档位
export const distanceRanges = [
  { id: "500m", name: "500米内", max: 500 },
  { id: "1km", name: "1公里内", max: 1000 },
  { id: "3km", name: "3公里内", max: 3000 },
  { id: "5km", name: "5公里内", max: 5000 },
  { id: "all", name: "全部距离", max: Infinity }
]

// 模拟用户数据
export const mockUser: User = {
  id: "user-1",
  name: "管理学院新闻宣传中心",
  avatar: "/pic/extracted/posters/A001.png",
  level: 8,
  points: 4860,
  badges: ["官方账号", "内容运营", "优质发布者"],
  joinedActivities: 7,
  publishedActivities: 6,
  followers: 156,
  following: 89,
  followingOrganizations: ["org-A001", "org-A002", "org-A006", "org-B101", "org-B103"],
  followingOrganizers: ["org-A001", "org-A002", "org-A006", "org-B101", "org-B103"]
}

// 我的收藏活动（用于收藏页与个人中心角标）
export const mockFavoriteActivityIds: string[] = [
  "real-A002",
  "real-A005",
  "fake-B101",
  "fake-B103",
  "fake-B104",
  "fake-B106"
]

// 我的发布活动（用于我的发布页与统计）
export const mockPublishedActivitiesMeta: PublishedActivityMeta[] = [
  { activityId: "fake-B102", status: "published", views: 986, comments: 29 },
  { activityId: "fake-B103", status: "pending", views: 421, comments: 11 },
  { activityId: "fake-B104", status: "published", views: 1523, comments: 47 },
  { activityId: "fake-B105", status: "draft", views: 206, comments: 5 },
  { activityId: "real-A006", status: "pending", views: 638, comments: 18 },
  { activityId: "real-A007", status: "published", views: 1180, comments: 34 }
]

// 发布审核历史（用于发布记录页）
export const mockPublishHistoryRecords: PublishHistoryRecord[] = [
  { id: "pub-h-1", activityId: "fake-B102", status: "approved", submitTime: "2026-04-08 10:30" },
  { id: "pub-h-2", activityId: "fake-B103", status: "pending", submitTime: "2026-04-10 14:10" },
  { id: "pub-h-3", activityId: "fake-B105", status: "draft", submitTime: "2026-04-12 09:20" },
  { id: "pub-h-4", activityId: "real-A006", status: "rejected", submitTime: "2026-04-09 16:20", feedback: "请补充活动结束时间与人数上限说明" },
  { id: "pub-h-5", activityId: "real-A007", status: "approved", submitTime: "2026-04-07 11:40" },
  { id: "pub-h-6", activityId: "fake-B104", status: "approved", submitTime: "2026-04-06 18:05" }
]

// 我参加的活动（日历用）
export const mockMyActivities: MyActivity[] = [
  {
    id: "my-1",
    activityId: "real-A006",
    title: "预告 | 华科大戏剧团春季小剧场《无所顾忌》邀请函",
    date: "2026-04-11",
    time: "14:00",
    location: "东十二F302",
    status: "completed",
    daysUntil: 0
  },
  {
    id: "my-2",
    activityId: "real-A007",
    title: "预告 | 周末音乐会第5期——长笛浪漫之夜",
    date: "2026-04-12",
    time: "19:30",
    location: "东十二F302音乐智慧教室",
    status: "completed",
    daysUntil: 0
  },
  {
    id: "my-3",
    activityId: "fake-B101",
    title: "春日夜跑打卡计划（一期）",
    date: "2026-04-18",
    time: "19:00",
    location: "东操场",
    status: "upcoming",
    daysUntil: 4
  },
  {
    id: "my-4",
    activityId: "fake-B102",
    title: "创新创业路演工作坊",
    date: "2026-04-21",
    time: "14:30",
    location: "启明学院A201",
    status: "upcoming",
    daysUntil: 7
  },
  {
    id: "my-5",
    activityId: "fake-B104",
    title: "校园露天电影夜《海上钢琴师》",
    date: "2026-04-19",
    time: "20:00",
    location: "青年广场草坪",
    status: "upcoming",
    daysUntil: 5
  },
  {
    id: "my-6",
    activityId: "fake-B103",
    title: "心理减压手作工坊",
    date: "2026-04-26",
    time: "15:00",
    location: "学生活动中心301",
    status: "upcoming",
    daysUntil: 12
  },
  {
    id: "my-7",
    activityId: "fake-B106",
    title: "志愿服务项目培训营",
    date: "2026-04-28",
    time: "18:40",
    location: "东十二S103",
    status: "upcoming",
    daysUntil: 14
  }
]

export const mockAuditSubmissions: AuditSubmissionRecord[] = [
  {
    activityId: "fake-B106",
    submitTime: "2026-04-14 16:35",
    submittedToOrganizationId: "org-admin",
    submittedToOrganizationName: "管理学院新闻宣传中心",
    proposalFile: "志愿服务项目培训营-活动策划案-v3.docx",
    submitter: {
      name: "王雨辰",
      college: "管理学院",
      studentId: "2023110427",
      phone: "13800138066",
      avatar: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=120&h=120&fit=crop",
      role: "管理学院志愿队队长",
      bio: "负责志愿服务项目统筹与培训安排，已组织校内公益活动 12 场。"
    },
    coOrganizers: [
      {
        name: "李清雅",
        college: "管理学院",
        studentId: "2023110198",
        phone: "13800138077"
      },
      {
        name: "陈思睿",
        college: "公共管理学院",
        studentId: "2022110876",
        phone: "13800138088"
      }
    ]
  }
]

// 模拟消息数据
export const mockMessages: Message[] = [
  {
    id: "msg-1",
    type: "registration",
    title: "报名成功通知",
    content: "您已成功报名春日夜跑打卡计划（一期），请准时参加",
    time: "10分钟前",
    read: false,
    activityId: "fake-B101"
  },
  {
    id: "msg-2",
    type: "system",
    title: "系统通知",
    content: "恭喜您升级到 Lv.5，解锁新权益",
    time: "1小时前",
    read: false
  },
  {
    id: "msg-3",
    type: "interaction",
    title: "新的点赞",
    content: "户外探险家赞了您的活动摄影漫步",
    time: "2小时前",
    read: true
  },
  {
    id: "msg-4",
    type: "review",
    title: "审核通过",
    content: "您提交的活动创新创业路演工作坊已通过审核，即将发布",
    time: "昨天",
    read: true,
    activityId: "fake-B102"
  },
  {
    id: "msg-5",
    type: "system",
    title: "评价邀请",
    content: "您参加的周末音乐会第5期已结束，欢迎提交活动评价",
    time: "昨天",
    read: false,
    activityId: "real-A007"
  },
  {
    id: "msg-6",
    type: "system",
    title: "活动待审核",
    content: "管理学院志愿队提交的“志愿服务项目培训营”等待你审核，点击进入审核页面处理。",
    time: "刚刚",
    read: false,
    activityId: "fake-B106"
  }
]

// 轮播图数据
export const bannerData = [
  {
    id: "banner-1",
    image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&h=400&fit=crop",
    title: "春季活动季",
    subtitle: "精选户外活动等你来"
  },
  {
    id: "banner-2",
    image: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&h=400&fit=crop",
    title: "创业者大会",
    subtitle: "与行业大咖面对面"
  },
  {
    id: "banner-3",
    image: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&h=400&fit=crop",
    title: "亲子嘉年华",
    subtitle: "周末带娃好去处"
  }
]
