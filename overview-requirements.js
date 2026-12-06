// Research labels describe the existing summary. Citations and archived evidence keep their own text.
(()=>{
  const R=window.REQUIREMENTS_DATA;
  const labels={
    'elv-kr-4':'车辆回收设计','elv-kr-7':'部件拆换','elv-kr-13':'车辆循环护照','elv-kr-16':'车辆回收责任','elv-kr-26':'车辆规范处理',
    'elv-kr-6-content':'塑料再生含量','elv-kr-6-imports':'境外设施审计',
    'ppwr-kr-6':'可回收设计','ppwr-kr-7':'塑料再生含量','ppwr-kr-10':'包装减量设计','ppwr-kr-45':'生产者缴费',
    'ppwr-kr-8':'生物基材评估','ppwr-kr-9':'包装堆肥性能','ppwr-kr-11':'最低周转次数','ppwr-kr-12':'分类投放标识',
    'ppwr-kr-15':'包装合规评定','ppwr-kr-16':'供应商告知','ppwr-kr-19':'分销合规核验','ppwr-kr-25':'包装形式禁令',
    'ppwr-kr-67':'扩大禁售范围','ppwr-kr-47':'履责授权申请','ppwr-kr-5-4':'重金属限量','ppwr-kr-5-5':'PFAS限量',
    'ppwr-kr-11-1':'再用包装认定','ppwr-kr-12-2':'再用包装标签','ppwr-kr-12-4':'再生含量标示',
    'ppwr-kr-24-1':'包装空隙率','ppwr-kr-24-4':'销售包装空隙','ppwr-kr-26-1':'建立再用系统','ppwr-kr-27-1':'参与再用系统',
    'ppwr-kr-28-1':'再填充告知','ppwr-kr-29-1':'运输包装再用','ppwr-kr-29-2':'内部运输再用','ppwr-kr-29-3':'境内运输再用',
    'ppwr-kr-29-5':'组合包装再用','ppwr-kr-29-6':'饮料包装再用','ppwr-kr-30-4':'再用比例核算','ppwr-kr-31-1':'再用达标报告',
    'ppwr-kr-44-1':'建立登记名册','ppwr-kr-44-2':'生产者登记','ppwr-kr-44-7':'包装数量申报',
    'espr-kr-5':'产品生态设计','espr-kr-9':'数字产品护照','espr-kr-24':'未售产品披露','espr-kr-25':'服鞋销毁禁令',
    'batteries-kr-11':'电池拆换','batteries-kr-48':'供应链尽调','batteries-kr-56':'废电池费用','batteries-kr-77':'电子电池护照',
    'batteries-kr-8-disclosure':'再生含量披露','batteries-kr-8-minimum':'再生金属比例',
    'wsr-kr-4':'运输程序选择','wsr-kr-18':'运输随附文件','wsr-kr-39':'塑废出口禁令','wsr-kr-46':'境外设施审计','wsr-kr-59':'环境无害管理',
    'weee-kr-5':'废电器退回','weee-kr-7':'年度收集率','weee-kr-8':'废电器处理','weee-kr-12':'处理费用承担','weee-kr-15':'处理信息提供',
    'wfd-textiles-kr-22a':'纺织回收责任','wfd-textiles-kr-22b':'生产者登记','wfd-textiles-kr-22d':'旧纺织品分选','wfd-textiles-kr-9a':'食品废物减量',
    'fcm-plastics-core-scope':'材料上市条件','fcm-plastics-core-substances':'授权物质清单','fcm-plastics-core-migration':'特定迁移限量',
    'fcm-recycled-plastics-core-technology':'回收工艺授权','fcm-recycled-plastics-core-safety':'食品接触安全','fcm-recycled-plastics-core-registration':'脱污设施登记',
    'supd-kr-4':'一次用品减量','supd-kr-5':'塑料制品禁售','supd-kr-6-caps':'瓶盖连体设计','supd-kr-6-content':'饮料瓶再生料',
    'supd-kr-7':'塑料制品标识','supd-kr-8':'生产者担责','supd-kr-9':'饮料瓶收集','supd-kr-10':'消费者告知'
  };
  for(const r of R.requirements)if(labels[r.id])r.overviewLabel=labels[r.id];

  const policyId='supd-recycled-content',documentId=policyId+'-02026D1425-20260703';
  const doc=window.LEGAL_LIBRARY.documents.find(d=>d.id===documentId);
  const articles=new Map(window.LEGAL_LIBRARY.articles.map(a=>[a.id,a]));
  // For procedures triggered by a batch, accounting period or verification, show that trigger in the date column.
  function add(key,n,paragraph,label,summary,actor,when,more=[],scope='在成员国市场投放的适用一次性 PET 饮料瓶，按第1条定义。'){
    const primary=articles.get(documentId+'-art-'+n);
    const refs=[primary,...more.map(id=>articles.get(documentId+'-'+id))];
    const paragraphIndex=paragraph==null?0:primary.text.split('\n\n').findIndex(p=>p.startsWith(paragraph+'. '));
    const locator='Article '+n+(paragraph==null?'':'('+paragraph+')');
    R.requirements.push({
      id:policyId+'-kr-'+key,policyId,documentId,overviewLabel:label,titleZh:label,summaryZh:summary,obligationZh:summary,scope,
      responsibleActors:actor,paragraph:locator,paragraphIndex,topicIds:['recycled-materials'],legalNature:'委员会实施决定',
      applicationDates:[{kind:n===10?'fixed':n===9||n===2?'annual':'relative',date:n===10?'2030-01-01':null,condition:when}],
      provisionRefs:refs.map(a=>a.id),sourceRefs:refs.map(a=>({documentId,articleId:a.id,title:doc.short_title+' · '+(a.location||a.title),
        url:doc.html_url+'#'+a.anchor,version:doc.version,supports:a===primary?locator:'核算方法、适用条件或报表'})),
      legalBasis:['实施决定 (EU) 2026/1425 · '+locator,...more.map(id=>id.replace(/^art-/,'Article ').replace(/^anx-/,'Annex '))],
      sourceVersion:doc.version,verificationStatus:'source_located',lastVerified:'2026-12-04',auditIssues:[],displayOrder:n
    });
  }
  add('ratio',2,1,'再生含量核算','以该成员国当年上市 PET 瓶中的再生塑料重量除以同一统计范围内的全部塑料重量，按附件 I 公式 1–3 表示为百分比。','成员国','按日历年计算（第9条第1款）。',['anx-I','art-9','art-1']);
  add('weight',3,1,'塑料重量汇总','汇总该国当年上市 PET 瓶中的塑料重量。选择扣调出口或运往其他成员国的数量时，须按附件 I 公式 4–9 调整。','成员国','按日历年核算。',['anx-I','art-9']);
  add('adjustment',4,2,'再生重量调整','汇总 PET 瓶中的再生塑料重量。依第3条第2款调整塑料总重时，须按附件 I 公式 4 同步调整再生塑料重量。','成员国','调整相应年度塑料重量时。',['art-3','anx-I']);
  add('collection',5,1,'分项采集数据','向在本国市场投放 PET 瓶的经营者收集塑料和再生塑料重量，并分别汇总。','成员国','按日历年收集核算所需数据。',['art-9']);
  add('parts',5,2,'瓶件分别核算','成员国须确保经营者逐个瓶件核算并加总再生塑料重量。满足第2款的原料和技术条件时，以声明比例乘以瓶件重量；其他情形及混合工艺按第3、4款处理。','成员国；投放 PET 瓶的经营者','核算瓶件再生塑料重量时。',['art-6','anx-V']);
  add('points',6,1,'设置核算点','在适用第6条的方法下，材料化学或物理组成每次改变（含混料）均须设置核算点；PET 瓶上市时根据各瓶件的核算数据计算再生塑料重量。','采用第6条核算方法的经营者','材料组成改变时设点，成瓶上市时计算。',['art-5']);
  add('balance',7,7,'质量平衡周期','质量平衡核算期最长三个月。正余额可结转下一期，任何时候均不得出现负余额。','采用质量平衡法的经营者','每个核算期，最长三个月。',['art-6']);
  add('facility',7,8,'逐厂独立核算','质量平衡须按设施分别核算，归属量不得在同一公司的不同设施间或不同公司间转移。','采用质量平衡法的经营者','每次按质量平衡法核算时。',['art-6']);
  add('verification',8,1,'风险导向核查','按风险核验第5条第1款所收集的数据，无论消费后塑料废物在何处产生或再生。成员国仅可上报按本决定核算、收集和核验的数据。','成员国','向欧委会报送相应数据前。',['art-5','art-9']);
  add('declaration',8,3,'随批传递声明','每批供货随附附件 V 对应部分的再生含量声明；接收的供应商声明至少保存五年。未改变材料化学或物理组成且未混料的经营者只须转交所收到的声明。','供应材料的经济经营者','每批供货时；收到的声明至少保存五年。',['anx-V']);
  add('audit',8,5,'设施独立核验','适用第8条第4、5款条件的经营者须留存核算证据，接受核验机构逐设施核验。一般每年一次，符合定义的微型及中小企业每三年一次。','符合第8条第5款条件的经营者','每年或每三年核验；证据至少保存五年，成员国要求更久的从其规定。',['art-5','art-6']);
  add('certificates',8,10,'沿链传递证书','投入或产出阶段的材料不属于聚合物的经营者须向直接客户提供证书副本。投入和产出均为聚合物且已收到证书的经营者须继续转交；成员国收集上市经营者收到的证书及声明。','适用的材料经营者、成员国','取得相应证书后向直接客户传递，按规定收集。',['anx-IV']);
  add('report',9,2,'年度数据报送','按附件 II 向欧委会报送年度核算数据，并按附件 III 提交质量检查报告。附件 II 经勘误标灰的自愿填报项按表格说明处理。','成员国','按年报送，报告年度结束后18个月内电子提交（SUPD 第13条第1款）。',['anx-II','anx-III']);
  const report=R.requirements.at(-1),parent=window.LEGAL_LIBRARY.documents.find(d=>d.id==='supd-02019L0904-20260812');
  report.legalBasis.push('Directive (EU) 2019/904 · Article 13(1)–(2)');
  report.relatedActs=[{title:'SUPD 第13条 · 电子报送期限和质量报告',url:parent.html_url+'#art_13'}];
  add('review',10,null,'决定实施复审','欧盟委员会须复审本实施决定。','欧盟委员会','最迟于该日完成复审。',[],'实施决定 (EU) 2026/1425 整体。');
})();
