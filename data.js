/* 人工核验的数据快照。新增内容时保留来源、核验日期和历史角色；不要凭职责推定具体法案参与。 */
window.ATLAS = {
  checked_at: '2026-09-08',
  sources: {
    institutions:{title:'欧盟官网：机构类型及职能',url:'https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/types-institutions-and-bodies_en'},
    commission:{title:'欧盟委员会：组织方式',url:'https://commission.europa.eu/about/organisation_en'},
    env:{title:'DG ENV：职责、领导与组织',url:'https://commission.europa.eu/about/departments-and-executive-agencies/environment_en'},
    chart:{title:'DG ENV 官方组织图 · 2026-09-01',url:'https://commission.europa.eu/document/download/83af1d43-e926-4fbb-870b-b1bbfa4ce87c_en?filename=org_env_en.pdf',published_at:'2026-09-01'},
    grow:{title:'DG GROW：职责',url:'https://commission.europa.eu/about/departments-and-executive-agencies/internal-market-industry-entrepreneurship-and-smes_en'},
    sg:{title:'秘书处：职责',url:'https://commission.europa.eu/about/departments-and-executive-agencies/secretariat-general_en'},
    envi:{title:'欧洲议会 ENVI：现行名称与职责',url:'https://www.europarl.europa.eu/committees/en/envi/about'},
    council:{title:'欧盟理事会：职责及与欧洲理事会的区别',url:'https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/search-all-eu-institutions-and-bodies/council-european-union_en'},
    oeil:{title:'OEIL：PPWR 2022/0396(COD) · 参与者与程序',url:'https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2022%2F0396%28COD%29'},
    ppwr:{title:'欧盟委员会：PPWR 概述、实施与时间线',url:'https://environment.ec.europa.eu/topics/waste-and-recycling/packaging-waste_en'},
    lex:{title:'EUR-Lex：Regulation (EU) 2025/40 法规原文',url:'https://eur-lex.europa.eu/eli/reg/2025/40/oj/eng',access_note:'法源入口；本版概述由委员会专题页与 OEIL 交叉核验。'},
    cea:{title:'欧盟委员会：CEA 咨询公告 · 2025-08-01',url:'https://environment.ec.europa.eu/news/commission-launches-consultation-upcoming-circular-economy-act-2025-08-01_en',published_at:'2025-08-01'},
    cea2026:{title:'欧盟委员会：CEA 青年咨询与 2026 年计划',url:'https://environment.ec.europa.eu/news/young-voices-wanted-help-shape-circular-economy-act-2026-03-27_en',published_at:'2026-03-27'},
    ceastrategy:{title:'欧盟委员会：循环经济政策最新概述',url:'https://environment.ec.europa.eu/strategy/circular-economy_en'}
  },
  organisations:[
    {id:'ec',code:'European Commission',name:'欧盟委员会',en:'European Commission',kind:'欧盟机构',parent_id:null,description:'提出立法建议，并推动欧盟政策的执行。DG 是委员会内部的政策部门。立法提案由委员会正式提出，不能把单个 DG 写成独立的欧盟立法机关。',source_ids:['commission','institutions']},
    {id:'ep',code:'European Parliament',name:'欧洲议会',en:'European Parliament',kind:'欧盟机构',parent_id:null,description:'在普通立法程序中与欧盟理事会共同审议和通过立法。议会委员会承担专门领域审议工作，其报告与全体会议的决定需要分别记录。',source_ids:['institutions','oeil']},
    {id:'council',code:'Council of the EU',name:'欧盟理事会',en:'Council of the European Union',kind:'欧盟机构',parent_id:null,description:'由成员国部长参加，在普通立法程序中与欧洲议会共同立法。具体案卷还可以继续追踪工作组、COREPER 及部长会议。',source_ids:['council']},
    {id:'european-council',code:'European Council',name:'欧洲理事会',en:'European Council',kind:'欧盟机构',parent_id:null,description:'确定欧盟总体政治方向和优先事项，不承担通常的立法职能。它与欧盟理事会是两个不同机构。',source_ids:['institutions','council']},
    {id:'env',code:'DG ENV',name:'环境总司',en:'Directorate-General for Environment',kind:'总司 · DG',parent_id:'ec',description:'牵头委员会环境政策的制定与落实。本版以其循环经济相关组织分支及 PPWR 案卷为切入点。',political:'主管委员 Jessika Roswall；行政负责人（Director-General）Eric Mamer。两者分别是政治分工与行政领导角色。',source_ids:['env','chart'],snapshot_date:'2026-09-01'},
    {id:'grow',code:'DG GROW',name:'内部市场、工业、创业与中小企业总司',en:'Directorate-General for Internal Market, Industry, Entrepreneurship and SMEs',kind:'总司 · DG',parent_id:'ec',description:'负责货物单一市场及相关产业、企业政策。与某项循环经济法案的具体参与关系，需要另查案卷或工作文件；本版尚未录入。',source_ids:['grow','commission']},
    {id:'sg',code:'SG',name:'秘书处',en:'Secretariat-General',kind:'委员会部门',parent_id:'ec',description:'支持委员会集体工作，协调政策的一致性和机构运作。一般协调职责不能自动转化成某项法案的已确认参与记录。',source_ids:['sg']},
    {id:'env-b',code:'ENV.B',name:'竞争性循环经济与清洁工业政策',en:'Competitive Circular Economy & Clean Industrial Policy',kind:'Directorate · 司',parent_id:'env',description:'DG ENV 内部的 Directorate。本版展开其 B.1–B.4 四个 Unit，以官方组织图的部门名称说明工作领域。中文层级译法仅作辅助，不对应中国行政级别。',source_ids:['chart'],snapshot_date:'2026-09-01'},
    {id:'env-f',code:'ENV.F',name:'绿色外交与多边事务',en:'Green Diplomacy & Multilateralism',kind:'Directorate · 司',parent_id:'env',description:'DG ENV 的绿色外交与多边事务分支。本版选录其区域与双边环境合作 Unit，方便后续扩展中欧合作研究。',source_ids:['chart'],snapshot_date:'2026-09-01'},
    {id:'env-b1',code:'ENV.B.1',name:'生物经济与可持续材料',en:'Bioeconomy & Sustainable Materials',kind:'Unit · 处',parent_id:'env-b',description:'组织图列明的工作领域为生物经济与可持续材料。具体法案分工尚未在本版核验。',source_ids:['chart'],snapshot_date:'2026-09-01'},
    {id:'env-b2',code:'ENV.B.2',name:'工业排放与安全',en:'Industrial Emissions & Safety',kind:'Unit · 处',parent_id:'env-b',description:'组织图列明的工作领域为工业排放与安全。具体法案分工尚未在本版核验。',source_ids:['chart'],snapshot_date:'2026-09-01'},
    {id:'env-b3',code:'ENV.B.3',name:'循环经济与二次原材料',en:'Circular Economy & Secondary Raw Materials',kind:'Unit · 处',parent_id:'env-b',description:'组织图列明的工作领域为循环经济与二次原材料。部门名称本身不能证明其曾负责 PPWR 的某项具体条款，需进一步核验案卷、会议记录或工作计划。',source_ids:['chart'],snapshot_date:'2026-09-01'},
    {id:'env-b4',code:'ENV.B.4',name:'可持续产品',en:'Sustainable Products',kind:'Unit · 处',parent_id:'env-b',description:'组织图列明的工作领域为可持续产品。具体法案分工尚未在本版核验。',source_ids:['chart'],snapshot_date:'2026-09-01'},
    {id:'env-f2',code:'ENV.F.2',name:'区域与双边环境合作',en:'Regional & Bilateral Environmental Cooperation',kind:'Unit · 处',parent_id:'env-f',description:'组织图列明的工作领域为区域与双边环境合作。可作为后续中欧合作研究的机构入口，具体项目参与需要独立证据。',source_ids:['chart'],snapshot_date:'2026-09-01'},
    {id:'envi',code:'ENVI',name:'环境、气候与食品安全委员会',en:'Committee on the Environment, Climate and Food Safety',kind:'议会委员会',parent_id:'ep',description:'欧洲议会的专门委员会，涉及循环经济等环境议题。PPWR 历史案卷中的名称为 Environment, Public Health and Food Safety；历史角色保留案卷期间名称。',source_ids:['envi','oeil']}
  ],
  dossiers:[
    {id:'ppwr',code:'PPWR',name:'包装与包装废弃物法规',en:'Packaging and Packaging Waste Regulation',reference:'Regulation (EU) 2025/40 · 2022/0396(COD)',status:'基础法规已通过；已到一般适用日',status_type:'done',description:'覆盖包装设计、包装废弃物预防及管理等全生命周期要求。一般适用日期为 2026-08-12；不同义务可能另有过渡期。后续配套规则应单独建档，不能因基础法规程序完成就停止追踪。',source_ids:['oeil','ppwr','lex']},
    {id:'cea',code:'Circular Economy Act',name:'循环经济法案倡议',en:'Circular Economy Act',reference:'委员会政策倡议 · 正式程序编号待核实',status:'官方计划：2026 年；本版未核验到正式提案',status_type:'plan',description:'官方页面仍将其描述为即将推出的倡议。已有公众咨询及青年咨询记录。2026 年是委员会公布的计划时间，不代表议会与理事会已经通过或该法已经生效。',source_ids:['cea','cea2026','ceastrategy']}
  ],
  participation:[
    {id:'p1',org_id:'env',dossier_id:'ppwr',role:'委员会案卷所列负责 DG',stage:'提案与立法程序',certainty:'confirmed',time_label:'2022–2025 案卷记录',evidence:'OEIL 的 Key players 栏将 Environment 列为 Commission DG。该证据没有细分到 Unit。',source_ids:['oeil']},
    {id:'p2',org_id:'ec',dossier_id:'ppwr',role:'提出立法建议',stage:'提案',certainty:'confirmed',time_label:'2022-11-30',evidence:'委员会公布 COM(2022) 677 提案。正式提案主体是欧盟委员会。',source_ids:['oeil','ppwr']},
    {id:'p3',org_id:'ep',dossier_id:'ppwr',role:'共同立法 · 一读决定',stage:'立法审议',certainty:'confirmed',time_label:'2024-04-24',evidence:'议会作出一读决定；角色与委员会报告分别记录。',source_ids:['oeil']},
    {id:'p4',org_id:'council',dossier_id:'ppwr',role:'共同立法 · 正式通过',stage:'正式通过',certainty:'confirmed',time_label:'2024-12-16',evidence:'理事会在议会一读后通过法案。会议配置应以案卷为准，不能仅按政策主题猜测。',source_ids:['oeil']},
    {id:'p5',org_id:'envi',dossier_id:'ppwr',role:'议会主责委员会（历史）',stage:'委员会审议',certainty:'confirmed',time_label:'PPWR 立法程序期间',evidence:'当时名称为 Environment, Public Health and Food Safety。OEIL 列为 Committee responsible。',source_ids:['oeil']},
    {id:'p6',org_id:'ec',dossier_id:'cea',role:'启动公众咨询与证据征集',stage:'提案准备',certainty:'confirmed',time_label:'2025-08-01',evidence:'委员会公告确认咨询和证据征集已启动。',source_ids:['cea']},
    {id:'p7',org_id:'env',dossier_id:'cea',role:'发布咨询公告及相关信息',stage:'提案准备',certainty:'confirmed',time_label:'2025-08-01 起公开记录',evidence:'官方咨询公告署名 DG Environment。这里记录公开可核验的发布与咨询活动，不据此排除其他 DG 的参与。',source_ids:['cea','ceastrategy']},
    {id:'p8',org_id:'ec',dossier_id:'cea',role:'计划推出倡议',stage:'计划事项',certainty:'planned',time_label:'2026 年（计划）',evidence:'2026-03-27 官方公告列明 2026 年计划；后续实际提案日期和程序状态仍需核验。',source_ids:['cea2026','ceastrategy']}
  ],
  events:[
    {id:'e1',dossier_id:'ppwr',date:'2022-11-30',status:'confirmed',title:'委员会公布立法提案',description:'COM(2022) 677；进入普通立法程序。',org_ids:['ec','env'],source_ids:['oeil']},
    {id:'e2',dossier_id:'ppwr',date:'2024-04-24',status:'confirmed',title:'欧洲议会一读决定',description:'机构间谈判后的议会审议节点。',org_ids:['ep'],source_ids:['oeil']},
    {id:'e3',dossier_id:'ppwr',date:'2024-12-16',status:'confirmed',title:'欧盟理事会通过法案',description:'与此前的议会程序共同完成立法。',org_ids:['council'],source_ids:['oeil']},
    {id:'e4',dossier_id:'ppwr',date:'2025-02-11',status:'confirmed',title:'PPWR 生效',description:'生效日期与一般适用日期不同。',org_ids:[],source_ids:['ppwr']},
    {id:'e5',dossier_id:'ppwr',date:'2026-08-12',status:'confirmed',title:'一般适用日期',description:'具体义务仍须按条文核对过渡期。',org_ids:[],source_ids:['ppwr']},
    {id:'e6',dossier_id:'cea',date:'2025-08-01',status:'confirmed',title:'启动公众咨询与证据征集',description:'反馈截止日期为 2025-11-06，该轮咨询已结束。',org_ids:['ec','env'],source_ids:['cea']},
    {id:'e7',dossier_id:'cea',date:'2026-03-27',status:'confirmed',title:'发布青年咨询邀请',description:'为倡议准备收集青年意见。',org_ids:['ec','env'],source_ids:['cea2026']},
    {id:'e8',dossier_id:'cea',date:'2026 年（计划）',status:'planned',title:'委员会计划推出倡议',description:'按已核验的官方页面保留为计划；正式提案、立法通过和生效分别追踪。',org_ids:['ec'],source_ids:['cea2026','ceastrategy']}
  ]
};
