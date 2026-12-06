/* Catalogue additions reuse RESEARCH_UPDATE dossiers/sources and LEGAL_LIBRARY documents. */
(() => {
  'use strict';
  const d=window.RESEARCH_UPDATE, lib=window.LEGAL_LIBRARY;
  Object.assign(d.sources, {
  "r-ceap-communication": {
    "title": "CEAP 2020 · COM(2020) 98 final · 官方原文 PDF",
    "url": "https://www.consilium.europa.eu/media/47572/st_6766_2020_init_en.pdf",
    "publisher": "欧盟委员会；理事会官方文档库转送副本",
    "published_at": "2020-03-11",
    "checked_at": "2026-11-02",
    "source_kind": "policy_document",
    "document_type": "communication",
    "local_url": "./documents/ceap-2020-com-98.pdf",
    "note": "理事会封面转送委员会通报，不代表理事会共同制定法规。CELEX 52020DC0098。附件用户副本与官方封面身份一致。",
    "access": {
      "status": "accessible",
      "checked_at": "2026-11-02",
      "method": "官方页面正文读取",
      "evidence": "21页PDF可读取，理事会封面后附COM(2020)98；第2页为委员会文件封面。"
    }
  },
  "r-ceap-eurlex": {
    "title": "CEAP 2020 · EUR-Lex 文档身份",
    "url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52020DC0098",
    "publisher": "EUR-Lex",
    "published_at": "2020-03-11",
    "checked_at": "2026-11-02",
    "source_kind": "policy_document",
    "note": "规范标识入口；本轮直接访问出现反机器人验证，原文以已读理事会官方副本交叉核对。",
    "access": {
      "status": "challenge",
      "checked_at": "2026-11-02",
      "method": "网页读取",
      "evidence": "返回JavaScript/反机器人验证页；未计为可访问正文。"
    }
  },
  "r-waste-recycling-directory": {
    "title": "European Commission — Waste and Recycling",
    "url": "https://environment.ec.europa.eu/topics/waste-and-recycling_en",
    "publisher": "欧盟委员会 · DG ENV",
    "checked_at": "2026-11-02",
    "source_kind": "thematic_directory",
    "note": "官方主题目录；用于发现收录缺口，不是独立法律文件，不计入政策数量。",
    "access": {
      "status": "accessible",
      "checked_at": "2026-11-02",
      "method": "官方页面正文读取",
      "evidence": "已读取Overview及Policies目录。"
    }
  },
  "r-cea-eprs-2026": {
    "title": "EPRS · Circular economy act · PE 782.628（2026年1月）",
    "url": "https://www.europarl.europa.eu/RegData/etudes/BRIE/2026/782628/EPRS_BRI(2026)782628_EN.pdf",
    "publisher": "欧洲议会研究服务处 EPRS",
    "published_at": "2026-01",
    "checked_at": "2026-11-02",
    "source_kind": "research_briefing",
    "local_url": "./documents/cea-eprs-2026-782628.pdf",
    "note": "筹备阶段研究简报，反映2026年1月信息；不证明2026年11月的最新立法状态，不计为独立政策，不作为已通过法案依据。",
    "access": {
      "status": "challenge",
      "checked_at": "2026-11-02",
      "method": "官方URL访问与用户附件核对",
      "evidence": "官方URL返回验证页；用户提供的6页PDF封面、作者、编号和内容可读。"
    }
  }
});
  const accessUpdates={
  "r-cea-strategy": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "Circular Economy页面明确区分2020年通过的CEAP与筹备中的CEA。"
  },
  "r-cea-consultation": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "2025-08-01官方咨询公告可读；支持倡议存在，不作为已提案证据。"
  },
  "r-ppwr-topic": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "专题页Law部分列明Regulation(EU)2025/40，生效与一般适用日期。"
  },
  "r-espr-implementation": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "委员会实施页列明框架法规及2024-07-18生效时间。"
  },
  "r-wsr-topic": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "官方政策说明可读，保留法规及分阶段实施资料入口。"
  },
  "p-elv-topic": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "车辆专题页明确新法规及替代既有指令的框架；不采用总目录过时的提案措辞。"
  },
  "p-batteries-topic": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "电池政策说明可读，包含法规范围和正式法律链接。"
  },
  "p-weee-topic": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "WEEE政策说明明确指令、2012年生效及后续评估。"
  },
  "p-wfd-force": {
    "status": "accessible",
    "checked_at": "2026-11-02",
    "method": "官方页面正文读取",
    "evidence": "委员会官方公告明确2025-10-16修订生效，范围为纺织品与食品废物。"
  }
};
  for(const [id,access] of Object.entries(accessUpdates)){if(!d.sources[id])throw new Error("Unknown source: "+id);d.sources[id].access=access;d.sources[id].source_kind=id==='r-cea-strategy'?'thematic_directory':'official_policy_explanation';}
  Object.assign(d.sources["r-cea-strategy"],{title:"European Commission — Circular Economy",source_kind:"thematic_directory",note:"官方主题目录；概览、行动与相关工具仅作收录线索，不是独立法规。保留原ID供CEA来源引用。"});
  const ceap={
  "id": "ceap-2020",
  "code": "CEAP 2020",
  "name": "新循环经济行动计划（2020）",
  "en": "A new Circular Economy Action Plan — For a cleaner and more competitive Europe",
  "reference": "COM(2020) 98 final · CELEX 52020DC0098",
  "status": "已通过 · 委员会战略政策文件",
  "status_type": "strategy",
  "description": "委员会于2020年3月11日通过的战略行动计划，涵盖可持续产品、关键产品价值链和废物管理。计划中的立法行动不等于已经生效的法律义务。",
  "source_ids": [
    "r-ceap-communication",
    "r-ceap-eurlex",
    "r-cea-strategy"
  ],
  "checked_at": "2026-11-02",
  "adopted_at": "2020-03-11",
  "entry_into_force": null,
  "application_date": null,
  "catalogue": "strategies",
  "binding_effect": "non-binding",
  "sections": [
    {
      "label": "可持续产品政策框架",
      "locator": "第2节",
      "description": "产品设计、消费者和生产过程的政策方向。"
    },
    {
      "label": "关键产品价值链",
      "locator": "第3.1—3.7节",
      "description": "电子与ICT、电池与车辆、包装、塑料、纺织、建筑、食品水与营养物。"
    },
    {
      "label": "减少废物、提高资源价值",
      "locator": "第4节",
      "description": "废物预防、无毒循环、二次原材料市场与废物出口。"
    }
  ]
};
  if(d.dossiers.some(p=>p.id===ceap.id))throw new Error("Duplicate CEAP policy");
  d.dossiers.push(ceap);
  const metadata={
  "ppwr": {
    "document_type": "regulation",
    "legal_status": "in_force",
    "celex": "32025R0040",
    "catalogue": "legislation",
    "primary_source_ids": [
      "r-ppwr-topic"
    ],
    "identity_evidence": {
      "source_ids": [
        "r-ppwr-law",
        "r-ppwr-topic"
      ],
      "locator": "包装设计与废弃物管理；法规第1条",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "product",
        "id": "packaging",
        "source_ids": [
          "r-ppwr-topic"
        ],
        "locator": "包装设计与废弃物管理；法规第1条"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已有后续实施、修订或评估，需要持续跟踪。",
        "next_review_at": "2027-02-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "espr": {
    "document_type": "regulation",
    "legal_status": "in_force",
    "celex": "32024R1781",
    "catalogue": "legislation",
    "primary_source_ids": [
      "r-espr-implementation"
    ],
    "identity_evidence": {
      "source_ids": [
        "r-espr-law",
        "r-espr-implementation"
      ],
      "locator": "框架法规与产品生态设计；第1、5条",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "topic",
        "id": "ecodesign",
        "source_ids": [
          "r-espr-implementation"
        ],
        "locator": "框架法规与产品生态设计；第1、5条"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已有后续实施、修订或评估，需要持续跟踪。",
        "next_review_at": "2027-02-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "wsr": {
    "document_type": "regulation",
    "legal_status": "in_force",
    "celex": "32024R1157",
    "catalogue": "legislation",
    "primary_source_ids": [
      "r-wsr-topic"
    ],
    "identity_evidence": {
      "source_ids": [
        "r-wsr-law",
        "r-wsr-topic"
      ],
      "locator": "跨境废物运输；第1条",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "topic",
        "id": "waste-management",
        "source_ids": [
          "r-wsr-topic"
        ],
        "locator": "跨境废物运输；第1条"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已有后续实施、修订或评估，需要持续跟踪。",
        "next_review_at": "2027-02-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "cea": {
    "document_type": "initiative",
    "legal_status": "planned",
    "celex": null,
    "catalogue": "initiatives",
    "primary_source_ids": [
      "r-cea-consultation"
    ],
    "identity_evidence": {
      "source_ids": [
        "r-cea-strategy",
        "r-cea-consultation"
      ],
      "locator": "二次原材料单一市场；官方倡议目标，非已生效义务",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "topic",
        "id": "recycled-materials",
        "source_ids": [
          "r-cea-consultation"
        ],
        "locator": "二次原材料单一市场；官方倡议目标，非已生效义务"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "跟踪正式提案及程序编号；不因原计划日期到期自动改状态。",
        "next_review_at": "2026-12-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "elv": {
    "document_type": "regulation",
    "legal_status": "in_force",
    "celex": "32026R1738",
    "catalogue": "legislation",
    "primary_source_ids": [
      "p-elv-topic"
    ],
    "identity_evidence": {
      "source_ids": [
        "p-elv-topic"
      ],
      "locator": "车辆设计与报废管理；新法规范围及第1、2条",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "product",
        "id": "cars",
        "source_ids": [
          "p-elv-topic"
        ],
        "locator": "车辆设计与报废管理；新法规范围及第1、2条"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已有后续实施、修订或评估，需要持续跟踪。",
        "next_review_at": "2027-02-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "batteries": {
    "document_type": "regulation",
    "legal_status": "in_force",
    "celex": "32023R1542",
    "catalogue": "legislation",
    "primary_source_ids": [
      "p-batteries-topic"
    ],
    "identity_evidence": {
      "source_ids": [
        "p-batteries-topic"
      ],
      "locator": "电池全生命周期规则；第1、2条",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "product",
        "id": "batteries",
        "source_ids": [
          "p-batteries-topic"
        ],
        "locator": "电池全生命周期规则；第1、2条"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已有后续实施、修订或评估，需要持续跟踪。",
        "next_review_at": "2027-02-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "weee": {
    "document_type": "directive",
    "legal_status": "in_force",
    "celex": "32012L0019",
    "catalogue": "legislation",
    "primary_source_ids": [
      "p-weee-topic"
    ],
    "identity_evidence": {
      "source_ids": [
        "p-weee-law",
        "p-weee-topic"
      ],
      "locator": "废弃电气电子设备；指令第1、2条",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "product",
        "id": "electronics",
        "source_ids": [
          "p-weee-topic"
        ],
        "locator": "废弃电气电子设备；指令第1、2条"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已有后续实施、修订或评估，需要持续跟踪。",
        "next_review_at": "2027-02-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "wfd-textiles": {
    "document_type": "amending_directive",
    "legal_status": "in_force",
    "celex": "32025L1892",
    "catalogue": "legislation",
    "primary_source_ids": [
      "p-wfd-force"
    ],
    "identity_evidence": {
      "source_ids": [
        "p-wfd-law",
        "p-wfd-force"
      ],
      "locator": "修订的纺织品EPR与食品废物范围；2025/1892第1条",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "product",
        "id": "textiles",
        "source_ids": [
          "p-wfd-force"
        ],
        "locator": "修订的纺织品EPR与食品废物范围；2025/1892第1条"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已有后续实施、修订或评估，需要持续跟踪。",
        "next_review_at": "2027-02-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  },
  "ceap-2020": {
    "document_type": "communication",
    "legal_status": "adopted",
    "celex": "52020DC0098",
    "catalogue": "strategies",
    "primary_source_ids": [
      "r-ceap-communication"
    ],
    "identity_evidence": {
      "source_ids": [
        "r-ceap-communication"
      ],
      "locator": "委员会通报第2—4节，横向循环经济行动计划",
      "basis": "既有官方原文档案与本轮可读官方政策说明交叉核对；未将专题页当作法规文本。"
    },
    "associations": [
      {
        "kind": "horizontal",
        "id": "circular-economy",
        "source_ids": [
          "r-ceap-communication"
        ],
        "locator": "委员会通报第2—4节，横向循环经济行动计划"
      }
    ],
    "publication": {
      "intent": "publish",
      "last_checked_at": "2026-11-02",
      "review_scope": "文档身份、类型、基础状态及收录关联；不代表所有后续修法与配套措施已穷尽核验。",
      "update_assessment": {
        "decision": "monitor",
        "reason": "已通过的历史战略文件；跟踪实施及后续战略，不追溯改写原计划。",
        "next_review_at": "2027-05-02",
        "triggers": [
          "官方文件更新",
          "正式通过或撤回",
          "修法或废止",
          "来源失效"
        ]
      }
    }
  }
};
  for(const p of d.dossiers) { if(metadata[p.id]) Object.assign(p,metadata[p.id]); }
  d.dossiers.find(p=>p.id==="cea").source_ids.push("r-cea-eprs-2026");
  d.participation.push({id:"ceap-2020-commission-adoption",dossier_id:ceap.id,org_id:"ec",role:"通过委员会通报",stage:"战略政策通过",certainty:"confirmed",time_label:"2020-03-11",evidence:"COM(2020)98封面及委员会目录时间线；不据收件机构或网页管理者推断共同立法或具体处室角色。",source_ids:["r-ceap-communication","r-cea-strategy"],checked_at:"2026-11-02"});
  d.events.push({id:"ceap-2020-adopted",dossier_id:ceap.id,date:"2020-03-11",status:"confirmed",title:"委员会通过新循环经济行动计划",description:"通过非约束性战略通报；不产生Regulation式生效日，规划的措施须另查具体法案。",org_ids:["ec"],source_ids:["r-ceap-communication","r-cea-strategy"],checked_at:"2026-11-02"});
  lib.documents.push({
  "id": "ceap-52020DC0098",
  "policy_id": "ceap-2020",
  "celex": "52020DC0098",
  "title": "新循环经济行动计划（2020）",
  "short_title": "CEAP 2020 · COM(2020)98",
  "version": "2020-03-11 委员会通过文本",
  "kind": "委员会通报 · 战略与行动计划",
  "indexed": false,
  "note": "非Regulation，无单独法律生效日；按章节组织，不编造Article编号。",
  "html_url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52020DC0098",
  "pdf_url": "https://www.consilium.europa.eu/media/47572/st_6766_2020_init_en.pdf",
  "local_url": "./documents/ceap-2020-com-98.pdf",
  "history_url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52020DC0098",
  "checked_at": "2026-11-02",
  "article_count": 0
});
  window.CATALOG_REVIEW={
  "reviewed_at": "2026-11-02",
  "source_ids": [
    "r-cea-strategy",
    "r-waste-recycling-directory"
  ],
  "scope": "两份目录的Actions、Policies、战略、监测和Tools；不将新闻、活动或工具网页自动视为法律文件。不是欧盟全部循环经济法律的穷尽清单。",
  "gaps": [
    {
      "id": "covered-ceap-2020",
      "title": "循环经济行动计划2020",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": "ceap-2020",
      "document_identity": "52020DC0098",
      "document_type": "communication",
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。"
    },
    {
      "id": "covered-cea",
      "title": "循环经济法案倡议 CEA",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": "cea",
      "document_identity": null,
      "document_type": "initiative",
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。仅收录倡议，非正式法律。"
    },
    {
      "id": "covered-espr",
      "title": "可持续产品生态设计法规 ESPR",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": "espr",
      "document_identity": "32024R1781",
      "document_type": "regulation",
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。"
    },
    {
      "id": "covered-ppwr",
      "title": "包装与包装废弃物法规 PPWR",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy",
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": "ppwr",
      "document_identity": "32025R0040",
      "document_type": "regulation",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。"
    },
    {
      "id": "covered-batteries",
      "title": "电池法规",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy",
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": "batteries",
      "document_identity": "32023R1542",
      "document_type": "regulation",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。"
    },
    {
      "id": "covered-elv",
      "title": "车辆循环设计与报废车辆 ELV",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy",
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": "elv",
      "document_identity": "32026R1738",
      "document_type": "regulation",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。总目录仍用提案措辞，以正式法规及专题记录为准。"
    },
    {
      "id": "covered-wsr",
      "title": "废物运输法规 WSR",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy",
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": "wsr",
      "document_identity": "32024R1157",
      "document_type": "regulation",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。"
    },
    {
      "id": "covered-weee",
      "title": "废弃电气电子设备指令 WEEE",
      "coverage": "included",
      "directory_source_ids": [
        "r-cea-strategy",
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": "weee",
      "document_identity": "32012L0019",
      "document_type": "directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling_en",
      "checked_at": "2026-11-02",
      "next_action": "复用现有记录；不因两个目录同时出现而重复创建。"
    },
    {
      "id": "wfd-general",
      "title": "废物框架指令的一般规则",
      "coverage": "verify",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": "wfd-textiles",
      "document_identity": "32008L0098",
      "document_type": "directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/waste-framework-directive_en",
      "checked_at": "2026-11-02",
      "next_action": "现有记录聚焦2025/1892纺织品和食品废物修订，但已有2008/98/EC合并原文；扩展现有覆盖范围，先决定基础法/修法版本关系，不重复建法规。"
    },
    {
      "id": "empowering-consumers",
      "title": "绿色转型消费者赋权指令",
      "coverage": "missing",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": "32024L0825",
      "document_type": "directive",
      "evidence_url": "https://eur-lex.europa.eu/eli/dir/2024/825/oj/eng",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "repair-goods",
      "title": "促进商品维修指令（维修权）",
      "coverage": "missing",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": "32024L1799",
      "document_type": "directive",
      "evidence_url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024L1799",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "ied",
      "title": "工业与畜牧业排放指令修订",
      "coverage": "missing",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": "32024L1785",
      "document_type": "amending_directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/industrial-emissions-and-safety/industrial-and-livestock-rearing-emissions-directive-ied-20_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "textiles-strategy",
      "title": "可持续与循环纺织品战略",
      "coverage": "missing",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": "52022DC0141",
      "document_type": "communication",
      "evidence_url": "https://environment.ec.europa.eu/strategy/textiles-strategy_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "monitoring-framework",
      "title": "修订循环经济监测框架",
      "coverage": "missing",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": "52023DC0306",
      "document_type": "communication",
      "evidence_url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52023DC0306",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "landfill",
      "title": "垃圾填埋指令",
      "coverage": "missing",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": "31999L0031",
      "document_type": "directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/landfill-waste_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "mining-waste",
      "title": "采掘业废物指令",
      "coverage": "missing",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": "32006L0021",
      "document_type": "directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/mining-waste_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "pcb",
      "title": "PCB/PCT处置指令",
      "coverage": "missing",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": "31996L0059",
      "document_type": "directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/pcbspcts_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "rohs",
      "title": "电子电器有害物质限制指令 RoHS",
      "coverage": "missing",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": "32011L0065",
      "document_type": "directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/rohs-directive_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "sludge",
      "title": "污水污泥指令",
      "coverage": "missing",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": "31986L0278",
      "document_type": "directive",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/sewage-sludge_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "ships",
      "title": "船舶回收法规",
      "coverage": "missing",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": "32013R1257",
      "document_type": "regulation",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/ships_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "pops",
      "title": "持久性有机污染物法规 POPs",
      "coverage": "missing",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": "32019R1021",
      "document_type": "regulation",
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/waste-containing-pops_en",
      "checked_at": "2026-11-02",
      "next_action": "核对现行正式文本、状态、关联和更新安排后，方可加入正式政策目录。"
    },
    {
      "id": "green-claims",
      "title": "绿色声明提案",
      "coverage": "verify",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/topics/circular-economy-topics/green-claims_en",
      "checked_at": "2026-11-02",
      "next_action": "目录记载提案，须进一步核对最新程序及是否撤回，不能据目录判断仍在审议。"
    },
    {
      "id": "microplastics-reach",
      "title": "有意添加微塑料的REACH限制",
      "coverage": "verify",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/topics/plastics/microplastics_en",
      "checked_at": "2026-11-02",
      "next_action": "目录明确已有2023年限制，但须定位修订法规、现行附件和过渡期限。"
    },
    {
      "id": "plastic-pellets",
      "title": "塑料颗粒流失／非故意微塑料释放措施",
      "coverage": "verify",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/topics/plastics/microplastics_en",
      "checked_at": "2026-11-02",
      "next_action": "目录仍使用2023年提案表述，须查现行正式文本与程序；与REACH有意添加限制分开。"
    },
    {
      "id": "bioeconomy",
      "title": "生物经济战略",
      "coverage": "verify",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/bioeconomy-strategy_en",
      "checked_at": "2026-11-02",
      "next_action": "关联战略页面不等于单一文件；须区分战略版本及更新文件。"
    },
    {
      "id": "plastics-strategy",
      "title": "塑料战略",
      "coverage": "verify",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/plastics-strategy_en",
      "checked_at": "2026-11-02",
      "next_action": "须定位委员会通报和版本；不把所有塑料措施合并成一部法规。"
    },
    {
      "id": "construction",
      "title": "建筑与拆除废物",
      "coverage": "verify",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/construction-and-demolition-waste_en",
      "checked_at": "2026-11-02",
      "next_action": "专题涉及WFD、目标和指南；先映射已录WFD。不能创建名为建筑废物的假法规。"
    },
    {
      "id": "waste-oil",
      "title": "废油管理",
      "coverage": "verify",
      "directory_source_ids": [
        "r-waste-recycling-directory"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/topics/waste-and-recycling/waste-oil_en",
      "checked_at": "2026-11-02",
      "next_action": "先核对WFD第21条及旧指令废止关系，优先扩展已有WFD记录。"
    },
    {
      "id": "reference-ecolabel",
      "title": "EU Ecolabel",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-stakeholders",
      "title": "European Circular Economy Stakeholder Platform",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-levels",
      "title": "Level(s) 可持续建筑框架",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-emas",
      "title": "EMAS 生态管理与审计",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-gpp",
      "title": "绿色公共采购",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-raw-materials",
      "title": "Raw materials initiative",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-eco-innovation",
      "title": "Eco-innovation action plan",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-eip-raw",
      "title": "European Innovation Partnership on Raw Materials",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-footprint",
      "title": "Environmental Footprint methods",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-espr-implementation",
      "title": "ESPR 实施工具与工作计划",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://green-forum.ec.europa.eu/implementing-ecodesign-sustainable-products-regulation_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    },
    {
      "id": "reference-etv",
      "title": "EU Environmental Technology Verification",
      "coverage": "reference",
      "directory_source_ids": [
        "r-cea-strategy"
      ],
      "existing_policy_id": null,
      "document_identity": null,
      "document_type": null,
      "evidence_url": "https://environment.ec.europa.eu/strategy/circular-economy_en",
      "checked_at": "2026-11-02",
      "next_action": "目录中的工具、平台或实施入口，不计政策数；如需收录其背后的法规、通报或建议，先单独核对具体文档。"
    }
  ],
  "known_access_issues": [
    {
      "url": "https://commission.europa.eu/energy-climate-change-environment/standards-tools-and-labels/products-labelling-rules-and-requirements/ecodesign-sustainable-products-regulation_en",
      "issue": "Circular Economy目录中的ESPR链接返回404，改用已读Green Forum实施页；未修改原法规身份。"
    },
    {
      "url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:52020DC0098",
      "issue": "EUR-Lex返回反机器人验证，保留规范链接并提供可读取的理事会官方PDF副本。"
    },
    {
      "url": "https://www.europarl.europa.eu/RegData/etudes/BRIE/2026/782628/EPRS_BRI(2026)782628_EN.pdf",
      "issue": "官方URL本轮返回验证页；附件仅作2026年1月研究参考，不支持当前立法状态。"
    }
  ]
};
})();
