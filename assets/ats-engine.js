// The rules behind the ATS Resume Checker: read a resume, read a job description, score, rewrite, lay out.
// No page code in here, so it can also be run and tested with Node. assets/ats.js is the page.
(function (root, make) {
  if (typeof module !== 'undefined' && module.exports) module.exports = make(); else root.ATS = make();
})(this, function () {
  'use strict';

  // ---- Keywords ----
  // "Label" or "Label=pattern|pattern". A pattern list replaces the label, so it must match the label too.
  // After "~" come related names: they count as evidence, but they are never swapped for the label.
  const HARD = `
Python;Java;JavaScript=javascript|js(?= |,|/);TypeScript;C#;C++;.NET=\\.net(?: core| framework)?;Golang=golang|go lang;Rust=!Rust;Ruby;PHP;Scala;Kotlin;Swift=!Swift;R programming=!R(?=,| programming| and Python|/Python);MATLAB;Perl;Bash=bash|shell script(?:s|ing)?;PowerShell;SQL;T-SQL;PL/SQL;HTML=html5?;CSS=css3?;VBA;COBOL
React=react(?:\\.?js)?(?! native| to);React Native;Angular;Vue=vue(?:\\.?js)?;Next.js=next\\.?js;Node.js=node\\.?js;NestJS=nest\\.?js;Django;Flask;FastAPI;Spring Boot=spring ?boot;ASP.NET=asp\\.net;Tailwind CSS=tailwind(?: css)?;GraphQL;REST APIs=rest(?:ful)?(?: web)? (?:apis?|services?)|rest;gRPC;Microservices=micro-?services?;Event-driven architecture=event[- ]driven(?: architectures?)?;Distributed systems;API design;API management=api management|apim;OAuth=oauth(?: ?2(?:\\.0)?)?;OpenID Connect=openid connect|oidc;SAML;Single sign-on=single sign-?on|sso
AWS=aws|amazon web services;Azure=(?:microsoft )?azure;GCP=gcp|google cloud(?: platform)?;AWS Lambda=lambda;Amazon S3=s3;Amazon EC2=ec2;DynamoDB;CloudFormation;Amazon Bedrock=bedrock;Amazon SageMaker=sagemaker;Amazon Redshift=redshift;Azure Data Factory=data factory|adf;Azure Synapse=synapse(?: analytics)?;Azure DevOps;Azure Functions;Azure Monitor;Azure OpenAI;Microsoft Foundry=(?:microsoft|azure ai) foundry;Microsoft Fabric=(?:microsoft|ms) fabric;Azure Virtual Desktop=(?:azure|windows) virtual desktop|avd;Entra ID=(?:microsoft )?entra(?: id)?|azure ad|azure active directory;Active Directory;Cosmos DB=cosmos ?db;ADLS=adls(?: gen2)?|azure data lake(?: storage)?;BigQuery;Vertex AI;Serverless;Cloud architecture=cloud architect(?:ure|ures|s)?;Cloud migration=cloud migrations?|migrat\\w+ to (?:the cloud|azure|aws|gcp);Cloud security
Docker;Kubernetes=kubernetes|k8s~aks|eks|gke|openshift;Helm=!Helm;Terraform;Bicep;Ansible;Infrastructure as code=infrastructure[- ]as[- ]code|iac~terraform|bicep|cloudformation;CI/CD=ci ?/ ?cd|continuous integration(?:(?: and|/|,)? ?continuous (?:delivery|deployment))?~jenkins|github actions|gitlab ci;Jenkins;GitHub Actions;GitLab;Git=git(?!hub|lab);GitHub;DevOps;DevSecOps;Site reliability engineering=site reliability(?: engineering)?|sre;Linux=linux|unix;Windows Server;VMware;Virtualization;Networking=networking|tcp/ip;Load balancing;Monitoring;Observability;Datadog;Splunk;Grafana;Prometheus;New Relic;Dynatrace;Incident management=incident (?:management|response);Root cause analysis=root[- ]cause(?: analysis)?|rca;Disaster recovery=disaster recovery|ha/dr;High availability;Performance tuning=performance (?:tuning|optimi[sz]ation);Capacity planning
PostgreSQL=postgres(?:ql)?;MySQL;SQL Server=(?:ms )?sql server|mssql;Oracle;MongoDB;Redis;Elasticsearch=elastic ?search;NoSQL~mongodb|cosmos ?db|dynamodb|cassandra;Cassandra;Snowflake;Databricks;Apache Spark=!Spark|apache spark|pyspark;Hadoop;Kafka=(?:apache )?kafka;RabbitMQ;Service Bus;Event Grid;Airflow=(?:apache )?airflow;dbt;Data modeling=data model(?:l?ing|s)?;Data warehousing=data warehous(?:e|es|ing);Data lake=data lakes?|lakehouse~adls;Data pipelines=data pipelines?;ETL=etl|elt|extract,? transform,? (?:and )?load;Data engineering=data engineer(?:ing|s)?;Data governance;Data quality;Data analysis=data analy(?:sis|tics)|analy[sz](?:e|ed|ing) data;Data visualization=data visuali[sz]ations?~power bi|tableau|looker;Master data management=master data(?: management)?|mdm;Power BI;Tableau;Looker;Excel=!Excel|microsoft excel;Power Apps;Power Automate;Power Platform;KQL=kql|kusto;Business intelligence;Reporting=reporting;Dashboards;Forecasting;Statistics=statistics|statistical(?: analysis| modeling)?;A/B testing
Machine learning=machine learning|ml;Deep learning;Generative AI=generative ai|gen ?ai;LLMs=llms?|large language models?;RAG=rag|retrieval[- ]augmented(?: generation)?;AI agents=ai agents?|agentic(?: ai| workflows?)?;Prompt engineering;Natural language processing=natural language processing|nlp;Computer vision;MLOps=ml ?ops;LLMOps;PyTorch;TensorFlow;scikit-learn=scikit-?learn|sklearn;Pandas=pandas;NumPy;LangChain;LangGraph;LlamaIndex=llama ?index;Semantic Kernel;Model Context Protocol=model context protocol|mcp;Embeddings;Vector databases=vector (?:databases?|stores?|search)~pinecone|faiss|pgvector|weaviate|chroma;OpenAI;Responsible AI;AI governance;AI strategy;Fine-tuning=fine[- ]tun(?:ing|ed)
Enterprise architecture=enterprise architect(?:ure)?;Solution architecture=solutions? architect(?:ure)?;System design=systems? design;TOGAF;Technical leadership;Software development life cycle=software development life ?cycle|sdlc;Unit testing=unit tests?|unit testing;Test automation=test automation|automated test(?:s|ing)|qa automation;Selenium;Playwright=!Playwright;Cypress=!Cypress;Quality assurance=quality assurance|qa;User acceptance testing=user acceptance test(?:s|ing)|uat;Debugging;Code review;Technical documentation
Cybersecurity=cyber ?security|information security;Security architecture;Zero trust=zero[- ]trust;Identity and access management=identity (?:and|&) access management|iam;RBAC=rbac|role[- ]based access(?: controls?)?;MFA=mfa|multi-?factor(?: authentication)?;SIEM;Vulnerability management;Penetration testing;Risk management;Risk assessment;Compliance;HIPAA;GDPR;SOX=sox|sarbanes[- ]oxley;SOC 2=soc ?2;PCI DSS=pci(?:[- ]dss)?;NIST;ISO 27001=iso ?27001;FedRAMP;Auditing=audit(?:s|ing)?
Agile=agile;Scrum;Kanban;SAFe=!SAFe|scaled agile;Jira;Confluence;Project management=project manage(?:ment|r);Program management=program manage(?:ment|r);Product management=product manage(?:ment|r);Product roadmap=(?:product )?roadmaps?;Change management;Vendor management=vendor (?:management|relationships?);Budget management=budget(?:s|ing)?(?: management)?;Resource planning;Process improvement=process improvements?|continuous improvement;Six Sigma=(?:lean )?six sigma;ITIL;ServiceNow;Requirements gathering=requirements? (?:gathering|analysis|elicitation)|gather\\w* requirements;Business analysis;Business development;Digital transformation;Strategic planning;Operations management;Contract negotiation;P&L management=p ?& ?l(?: management)?|profit and loss;KPIs=kpis?|key performance indicators?;SLAs=slas?|service[- ]level agreements?;PMO=pmo|project management office
Salesforce;HubSpot;Marketo;Workday;SAP=!SAP;ERP=erp|enterprise resource planning;CRM=crm|customer relationship management;NetSuite;QuickBooks;Dynamics 365=dynamics(?: 365)?;SharePoint;Microsoft 365=(?:microsoft|office|m) ?365|microsoft office|ms office;Google Analytics;SEO=seo|search engine optimi[sz]ation;SEM;Content marketing;Content strategy;Email marketing;Social media=social media(?: marketing)?;Digital marketing;Market research;Brand management;Copywriting;Lead generation;Account management=account manage(?:ment|r);Sales strategy;Presales=pre-?sales;Customer success;Customer service=customer (?:service|support);E-commerce=e-?commerce;Event planning
Financial analysis;Financial modeling=financial model(?:s|l?ing);Financial reporting;Accounting;Bookkeeping;Accounts payable;Accounts receivable;Accounts reconciliation=reconciliations?;GAAP=(?:us )?gaap;IFRS;Payroll;Tax preparation;Underwriting;Procurement;Supply chain=supply chain(?: management)?;Logistics;Inventory management=inventory(?: management| control)?;Order management;Warehouse management;Manufacturing;Lean manufacturing;Quality control
Recruiting=recruit(?:ing|ment)|talent acquisition;Onboarding;Employee relations;Performance management;Compensation and benefits;Training and development;Curriculum development;Lesson planning;Classroom management;Instructional design
Patient care;Electronic health records=electronic (?:health|medical) records?|ehr|emr;Epic Systems=!Epic(?= |,|\\.|$);Cerner;Medication administration;Case management;Clinical research;Medical billing;Medical coding=medical coding|icd-?10;FHIR;HL7;CPR;Healthcare analytics
Figma;Adobe Creative Suite=adobe (?:creative (?:suite|cloud)|photoshop|illustrator|indesign);UX design=ux(?: design)?|user experience;UI design=ui(?: design)?|user interface;User research;Wireframing=wireframes?|wireframing;Prototyping=prototyp(?:es?|ing);Design systems;Accessibility=accessibility|wcag;AutoCAD;SolidWorks;Revit`;
  const SOFT = `Communication=communicat(?:ion|e|es|ing|or)(?: skills)?;Leadership=leadership|led|leading;Collaboration=collaborat\\w+|cross[- ]functional;Problem solving=problem[- ]solving|solv(?:e|ed|ing) (?:complex )?problems?;Stakeholder management=stakeholders?(?: management| engagement)?;Mentoring=mentor(?:s|ed|ing|ship)?|coach(?:ed|ing);Time management=time management|prioriti[sz]\\w+;Presentation skills=present(?:ation|ations|ed|ing)(?: skills)?;Critical thinking=critical thinking|analytical(?: skills| thinking)?;Attention to detail=attention to detail|detail[- ]oriented;Teamwork=teamwork|team player;Adaptability=adaptab(?:le|ility);Negotiation=negotiat\\w+;Decision making=decision[- ]making;Customer focus=customer[- ](?:focus(?:ed)?|obsess(?:ed|ion)|centric)`;
  // Names that mean exactly the same thing. Only these are ever swapped into the resume's own sentences.
  const SAME = [['Kubernetes', 'K8s'], ['Entra ID', 'Azure AD', 'Azure Active Directory'], ['AWS', 'Amazon Web Services'], ['GCP', 'Google Cloud Platform'], ['IaC', 'Infrastructure as Code'],
    ['NLP', 'Natural Language Processing'], ['LLMs', 'Large Language Models'], ['RAG', 'Retrieval-Augmented Generation'], ['SEO', 'Search Engine Optimization'], ['CRM', 'Customer Relationship Management'],
    ['ERP', 'Enterprise Resource Planning'], ['KPIs', 'Key Performance Indicators'], ['SLAs', 'Service Level Agreements'], ['UAT', 'User Acceptance Testing'], ['RBAC', 'Role-Based Access Control'],
    ['MFA', 'Multi-Factor Authentication'], ['SSO', 'Single Sign-On'], ['SDLC', 'Software Development Life Cycle'], ['EHR', 'Electronic Health Records'], ['IAM', 'Identity and Access Management'],
    ['SRE', 'Site Reliability Engineering'], ['RCA', 'Root Cause Analysis'], ['MCP', 'Model Context Protocol'], ['MDM', 'Master Data Management'], ['PMO', 'Project Management Office']];

  const quote = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Patterns that start with "!" are case-sensitive, for names that are also ordinary words.
  const tester = (list) => {
    if (!list) return null;
    const exact = [], loose = [];
    let into = loose;
    // A leading "!" marks the first pattern only; the rest of the list ignores case.
    if (list[0] === '!') { const cut = splitTop(list.slice(1)); exact.push(cut[0]); loose.push(...cut.slice(1)); } else into.push(list);
    const wrap = (p) => '(?<![A-Za-z0-9])(?:' + p.join('|') + ')(?![A-Za-z0-9+#])';
    const a = exact.length ? new RegExp(wrap(exact), 'g') : null, b = loose.length ? new RegExp(wrap(loose), 'gi') : null;
    return (t) => [...(a ? t.matchAll(a) : []), ...(b ? t.matchAll(b) : [])].map((m) => m[0]);
  };
  const splitTop = (s) => { const out = ['']; let d = 0; for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (c === '|' && !d) out.push(''); else out[out.length - 1] += c; } return out; };
  const entry = (kind) => (raw) => {
    const [main, rel] = raw.trim().split('~'), eq = main.indexOf('=');
    const label = eq < 0 ? main : main.slice(0, eq);
    const pat = eq < 0 ? quote(main) + (/[a-z]$/.test(main) && !/s$/.test(main) ? 's?' : '') : main.slice(eq + 1);
    return { label, kind, find: tester(pat), rel: tester(rel) };
  };
  const LEX = [...HARD.trim().split(/[;\n]/).filter(Boolean).map(entry('hard')), ...SOFT.split(';').map(entry('soft'))];

  const STOP = new Set(('a an the and or of to in for with on at by from as is are be will our your you we us their they this that these those it its who what when where how why can may must should would could have has had do does did not no any all each other more most such than then over under into out up down about across within between while also per via etc including include includes using use used work working works role team teams job position candidate candidates company business ability able experience experienced years year skills skill strong excellent good great new well least plus required requirements preferred qualifications responsibilities knowledge understanding related equivalent degree bachelor bachelors master masters phd field environment environments best practices opportunity opportunities employer employment status equal benefits salary range base pay time full part based help make ensure provide support people world day days one two three four five help join looking seeking apply application please if but so through both many high high-quality ideal successful proven demonstrated hands-on deep solid effective effectively ' +
    'monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december remote hybrid onsite usa us uk eeo pto ok id nice have what youll you\'ll we\'re you\'re i').split(/\s+/));
  const ACRO_STOP = new Set('US USA UK EU EEO EOE PTO OR AND THE FOR WITH NOT ALL YOU WE OUR ARE ID OK AM PM EST PST CST MST HR IT DEI ADA LGBTQ COVID FAQ CEO CTO CFO COO VP BS BA MS MA MBA PHD INC LLC LTD CO AZ CA NY TX WA FL IL MA GA NC VA CO OH PA NJ II III IV JD TBD NA RN DO IF IN ON AT TO OF BY AS IS IT BE K'.split(' '));

  // ---- Reading the job description ----
  const HEADS = [
    ['noise', /\b(benefits|perks|compensation|salary|pay (range|transparency)|what we offer|equal (employment )?opportunity|eeo|about us|about the company|our (company|story|mission|values|culture)|who we are|privacy|accommodations?|how to apply|disclaimer|why (join|work))\b/i],
    ['preferred', /\b(preferred|nice[- ]to[- ]haves?|bonus|desired|pluses|a plus|good to have|additional qualifications)\b/i],
    ['required', /\b(requirements?|required|qualifications?|must[- ]haves?|what you('ll)? (need|bring|have)|what we('re| are)? (look|need)|skills|who you are|about you|you have|experience|education|minimum)\b/i],
    ['duties', /\b(responsibilit\w+|duties|what you('ll| will) (do|be doing|work)|the role|day[- ]to[- ]day|your impact|job (summary|description)|overview|key (tasks|accountabilities)|about the (role|job|position|team))\b/i],
  ];
  const WEIGHT = { required: 3, duties: 2, preferred: 1, noise: 0 };
  function readJob(text) {
    let zone = 'duties';
    const lines = [];
    for (const raw of text.replace(/\r/g, '').split('\n')) {
      const t = raw.trim();
      if (!t) continue;
      const words = t.split(/\s+/).length;
      if (words <= 8 && !/[.;,]$/.test(t) && !/^[•\-*·▪●]/.test(t)) {
        const h = HEADS.find((x) => x[1].test(t));
        if (h && (/:$/.test(t) || words <= 6)) { zone = h[0]; lines.push({ t, zone, head: true }); continue; }
      }
      // "Requirements: five years of ..." on one line
      const lead = t.match(/^([A-Za-z' -]{4,40}):\s+\S/);
      const h2 = lead && HEADS.find((x) => x[1].test(lead[1]));
      let z = h2 ? h2[0] : zone;
      if (z !== 'noise' && /\b(preferred|nice to have|a plus|bonus|ideally)\b/i.test(t)) z = 'preferred';
      lines.push({ t, zone: z });
    }
    return lines;
  }

  function findTerms(jd, jobTitle, company) {
    const lines = readJob(jd), found = new Map();
    const companyWords = new Set((company || '').toLowerCase().split(/\W+/).filter((w) => w.length > 1));
    const add = (key, make, zone, n, form) => {
      if (!WEIGHT[zone]) return;
      const cur = found.get(key) || { ...make(), count: 0, zone, form };
      cur.count += n;
      if (WEIGHT[zone] > WEIGHT[cur.zone]) cur.zone = zone;
      found.set(key, cur);
    };
    for (const l of lines) {
      if (l.head) continue;
      for (const e of LEX) {
        const hits = e.find(l.t);
        if (hits.length) add(e.label, () => ({ label: e.label, kind: e.kind, find: e.find, rel: e.rel }), l.zone, hits.length, hits[0]);
      }
    }
    // Names that are not in the list above: acronyms and capitalised product names inside a sentence, and phrases the posting repeats.
    const body = lines.filter((l) => !l.head && l.zone !== 'noise');
    const known = (w) => LEX.some((e) => e.find(w).length || (e.rel && e.rel(w).length)) || [...found.values()].some((f) => f.label.toLowerCase().includes(w.toLowerCase()));
    const generic = (w, zone, n, kind = 'hard') => {
      const plain = w.toLowerCase();
      if (known(w) || plain.split(/\s+/).some((x) => companyWords.has(x))) return;
      add('~' + plain, () => ({ label: w, kind, generic: true, find: tester(quote(plain).replace(/\s+/g, '[ -]') + (/s$/.test(plain) ? '' : 's?')), rel: null }), zone, n, w);
    };
    for (const l of body) {
      const t = l.t.replace(/^[•\-*·▪●\s]+/, '');
      if (t.split(/\s+/).length <= 6 && !t.includes(',')) continue;
      for (const m of t.matchAll(/(?<![A-Za-z0-9-])[A-Z][A-Z0-9]{1,5}(?![A-Za-z0-9-])/g)) if (!ACRO_STOP.has(m[0]) && !/^\d/.test(m[0])) generic(m[0], l.zone, 1);
      for (const m of t.matchAll(/(?<=[a-z,(/] ?)(?<=[ (/])([A-Z][a-z]+[A-Za-z]*(?: [A-Z][a-z]+[A-Za-z]*){0,2})/g)) {
        const words = m[1].split(' ');
        if (words.every((w) => !STOP.has(w.toLowerCase())) && !/^(Bachelor|Master|Computer|Science|Engineering|Degree|University|Arizona|Phoenix|York|California|Texas|United|States|America|Senior|Junior|Lead|Manager|Director|Inc|Information|Systems|Mathematics|Business|Administration)/.test(m[1])) generic(m[1], l.zone, 1);
      }
    }
    const pairs = new Map();
    for (const l of body) {
      const w = l.t.toLowerCase().replace(/[^a-z0-9+#/ '-]/g, ' , ').split(/\s+/);
      for (let i = 0; i < w.length - 1; i++) {
        if ([w[i], w[i + 1]].some((x) => STOP.has(x) || !/^[a-z][a-z-]{3,}$/.test(x))) continue;
        const k = w[i] + ' ' + w[i + 1], p = pairs.get(k) || { n: 0, zone: l.zone };
        p.n++; if (WEIGHT[l.zone] > WEIGHT[p.zone]) p.zone = l.zone;
        pairs.set(k, p);
      }
    }
    const jt = (jobTitle || '').toLowerCase();
    for (const [k, p] of pairs) if (p.n >= 2 && !jt.includes(k)) generic(k, p.zone, p.n, 'phrase');

    const terms = [...found.values()].map((f) => ({ ...f, weight: (WEIGHT[f.zone] + Math.min(f.count - 1, 3) * 0.5 + (jobTitle && f.find(jobTitle).length ? 1 : 0)) * (f.kind === 'soft' ? 0.35 : f.kind === 'phrase' ? 0.4 : f.generic ? 0.6 : 1) }));
    terms.sort((a, b) => b.weight - a.weight);
    return { lines, terms: terms.slice(0, 45) };
  }

  // ---- Reading the resume ----
  const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
  const POINT = '(?:' + MON + ",?\\s*'?\\d{2,4}|\\d{1,2}/\\d{2,4}|(?:19|20)\\d{2})";
  const RANGE = new RegExp('\\(?\\b(' + POINT + ')\\s*(?:-|–|—|−|to|through|until)\\s*(' + POINT + '|present|current|now|today|ongoing)\\b\\)?', 'i');
  const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  const when = (s, end, now) => {
    if (/present|current|now|today|ongoing/i.test(s)) return now.getFullYear() * 12 + now.getMonth() + 1;
    const y = s.match(/(\d{4}|\d{2})\s*$/); if (!y) return null;
    const year = y[1].length === 4 ? +y[1] : (+y[1] > 60 ? 1900 : 2000) + +y[1];
    const named = MONTHS.indexOf(s.trim().slice(0, 3).toLowerCase()), num = s.match(/^(\d{1,2})\//);
    const month = named >= 0 ? named : num ? Math.min(+num[1], 12) - 1 : end ? 11 : 0;
    return year * 12 + month + (end ? 1 : 0);
  };
  const SECTIONS = [
    ['summary', 'Professional Summary', /^(?:(?:professional|executive|career|personal) )?(?:summary|profile|objective|about(?: me)?|overview|statement)(?: of qualifications)?$/],
    ['certs', 'Certifications', /^(?:(?:professional|licenses?|training) ?(?:and|&)? ?)?certifi(?:cations?|cates?)(?: (?:and|&) [a-z ]+)?$|^licenses?(?: (?:and|&) [a-z ]+)?$/],
    ['skills', 'Skills', /^(?:(?:core|technical|key|professional|relevant|additional|areas? of|my) )*(?:skills?|competenc(?:y|ies)|expertise|technologies|tech stack|tools|proficienc(?:y|ies)|keywords|strengths)(?: (?:and|&) [a-z ]+| summary| set)?$/],
    ['experience', 'Work Experience', /^(?:(?:professional|work|relevant|career|employment|industry) )*(?:experience|history|employment|background)(?: history)?$|^where i(?:'ve| have) worked$/],
    ['projects', 'Projects', /^(?:(?:selected|key|personal|academic|notable|relevant) )*projects?(?: experience)?$/],
    ['education', 'Education', /^(?:education(?:al)?(?: background| history)?|academic (?:background|history|qualifications))(?: (?:and|&) [a-z ]+)?$/],
    ['other', '', /^(?:awards?|hono(?:u?)rs|achievements|accomplishments|key achievements|publications?|patents|volunteer(?:ing)?(?: experience| work)?|community|languages|interests|hobbies|affiliations|memberships?|professional (?:affiliations|memberships|development)|training|courses|coursework|references|speaking|leadership|activities|additional information)(?: (?:and|&) [a-z ]+)?$/],
  ];
  const BULLET = /^\s*(?:[•●▪◦‣∙·■□➢➤✓✔►»*]|[-–—](?=\s)|o(?=\s{1,}[A-Z]))\s*/;
  const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/, PHONE = /(?:\+?\d{1,3}[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b/;
  const CONTACT = new RegExp(EMAIL.source + '|' + PHONE.source + '|linkedin|github|https?:|www\\.|\\b[A-Z][a-z]+(?: [A-Z][a-z]+)?, ?(?:[A-Z]{2}|[A-Z][a-z]+)\\b(?: \\d{5})?|\\[(?:phone|email)\\]', '');
  const TITLE = /\b(engineer|architect|manager|director|analyst|developer|administrator|consultant|specialist|lead|head|officer|coordinator|associate|assistant|scientist|designer|president|vp|intern|technician|supervisor|representative|advisor|strategist|accountant|nurse|teacher|instructor|editor|writer|programmer|owner|founder|principal|partner|recruiter|attorney|planner|controller|executive|clerk|agent|trainer|researcher|producer)s?\b/i;
  const sentenceCase = (s) => s.toLowerCase().replace(/(^|[\s/&-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(And|Of|The|In|For)\b/g, (m, w, i) => (i ? m.toLowerCase() : m));
  const headOf = (line) => {
    const t = line.replace(/^[^\p{L}]+|[\s:_\-–—=]+$/gu, '').trim();
    if (!t || t.split(/\s+/).length > 6) return null;
    // "P R O F I L E" style spacing
    const flat = (/^(?:\S ){3,}\S$/.test(t) ? t.replace(/ /g, '') : t).toLowerCase().replace(/’/g, "'");
    const s = SECTIONS.find((x) => x[2].test(flat));
    return s ? { key: s[0], std: s[1], raw: t } : null;
  };
  let nextId = 1;
  const block = (k, t, r) => { const b = { id: 'b' + nextId++, k, t: t.trim() }; if (r) b.r = r; return b; };

  // unwrapped: the text came from a Word file, where one line is one whole paragraph.
  function readResume(text, unwrapped) {
    const lines = text.replace(/\r/g, '').replace(/[  -  ]/g, ' ').replace(/[​﻿­]/g, '').replace(/[ﬁ]/g, 'fi').replace(/[ﬂ]/g, 'fl').split('\n')
      .map((l) => l.trimEnd()).filter((l) => !/^\s*(?:page )?\d+ (?:of|\/) \d+\s*$/i.test(l));
    const doc = { name: '', tag: '', contact: [], sections: [] };
    let cur = null, blank = false, prevLong = false, prevOpen = false;
    const open = (key, title, raw) => { cur = { key, title, raw: raw || title, blocks: [] }; doc.sections.push(cur); };
    const intro = [];
    const anyBullets = new Map();
    // A short capitalised line that names a job, or that has dates right after it, starts a new job even after an unfinished sentence.
    const newJob = (i, t, n) => ['experience', 'projects'].includes(cur.key) && /^[A-Z0-9]/.test(t) && n <= 12 && !/[.;,]$/.test(t) && ((n <= 7 && TITLE.test(t)) || lines.slice(i + 1).filter((l) => l.trim()).slice(0, 2).some((l, k, a) => !BULLET.test(a[0]) && !BULLET.test(l) && l.trim().split(/\s+/).length < 16 && RANGE.test(l)));
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i];
      if (!raw.trim()) { blank = true; continue; }
      const h = !BULLET.test(raw) && headOf(raw);
      if (h && (doc.name || intro.length || h.key !== 'other')) {
        const combined = /\b(and|&)\b/i.test(h.raw);
        open(h.key, h.key === 'other' || (combined && h.key !== 'skills') ? sentenceCase(h.raw) : h.std, h.raw);
        blank = false; prevLong = prevOpen = false;
        continue;
      }
      const isB = BULLET.test(raw), t = raw.replace(BULLET, '').replace(/\t/g, '   ').trim();
      if (!t) continue;
      if (!cur) { intro.push({ t, isB }); blank = false; continue; }
      const last = cur.blocks[cur.blocks.length - 1];
      const range = !isB && t.match(RANGE);
      const words = t.split(/\s+/).length, starts = /^[a-z(&,]/.test(t);
      const sk = cur.key === 'skills';
      if (isB) {
        anyBullets.set(cur, true);
        cur.blocks.push(block(sk ? 'skill' : 'li', t));
      } else if (range && !sk && cur.key !== 'summary' && (words < 24)) {
        const rest = t.replace(range[0], '   ').replace(/^[\s|,•·–—-]+|[\s|,•·–—(-]+$/g, '').replace(/\s{3,}/g, ' | ').replace(/(?: \| )+[|,–-]? ?(?:\| )?/g, ' | ').trim();
        const dates = range[0].replace(/[()]/g, '').replace(/\s*(?:-|–|—|−)\s*/, ' – ');
        const head = last && (last.k === 'job' || last.k === 'sub') ? last : null;
        if (!rest && head && !head.r) head.r = dates;
        else if (head && !cur.blocks.slice(cur.blocks.indexOf(head)).some((b) => b.k === 'li') && !cur.blocks.some((b, n) => n >= cur.blocks.length - 2 && b.r)) cur.blocks.push(block('sub', rest, dates));
        else cur.blocks.push(block('job', rest, dates));
      } else if (last && !blank && !unwrapped && !newJob(i, t, words) && (starts || (prevLong && prevOpen)) && (last.k === 'li' || last.k === 'p' || last.k === 'skill')) {
        last.t += (/[a-z]-$/.test(last.t) && starts ? '' : ' ') + t;
      } else if (sk) cur.blocks.push(block('skill', t));
      else if (cur.key === 'summary') { if (last && !blank) last.t += ' ' + t; else cur.blocks.push(block('p', t)); }
      else if (cur.key === 'experience' || cur.key === 'projects') {
        const short = words <= 14 && !/[.;]$/.test(t);
        if (short && last && (last.k === 'job' || last.k === 'sub') && !blank) cur.blocks.push(block('sub', t));
        else if (short && last && last.k === 'job' && !cur.blocks.slice(-2).some((b) => b.k === 'sub')) cur.blocks.push(block('sub', t));
        else if (short) cur.blocks.push(block('job', t));
        else cur.blocks.push(block('p', t));
      } else cur.blocks.push(block('p', t));
      blank = false;
      prevLong = raw.trim().length > 62; prevOpen = !/[.!?:;]$/.test(raw.trim());
    }
    // Everything above the first heading: name, headline, contact details, sometimes a summary.
    intro.forEach(({ t }, i) => {
      if (i === 0) {
        const bits = t.split(/\s*[|•·]\s*|\s{3,}/).filter(Boolean);
        if (!EMAIL.test(bits[0]) && bits[0].split(/\s+/).length <= 6) { doc.name = bits.shift(); t = bits.join(' | '); }
        if (!t) return;
        if (!doc.name) { /* no name on the first line: fall through and file the line */ }
        else if (!bits.length) return;
      }
      if (CONTACT.test(t) && t.split(/\s+/).length < 22) doc.contact.push(t.replace(/\s*[•·]\s*|\s{3,}/g, ' | ').replace(/\s*\|\s*(?:\|\s*)+/g, ' | '));
      else if (!doc.tag && t.split(/\s+/).length <= 16) doc.tag = t.replace(/\s{3,}/g, ' | ');
      else {
        let s = doc.sections.find((x) => x.key === 'summary');
        if (!s) { s = { key: 'summary', title: 'Professional Summary', raw: '', blocks: [] }; doc.sections.unshift(s); }
        if (s.blocks.length && s.intro) s.blocks[0].t += ' ' + t; else { s.blocks.unshift(block('p', t)); s.intro = true; }
      }
    });
    // Word and PDF files often lose the bullet marks. Long lines under a job are then its bullets.
    for (const s of doc.sections) if ((s.key === 'experience' || s.key === 'projects') && !anyBullets.get(s)) s.blocks.forEach((b) => { if (b.k === 'p') b.k = 'li'; });
    doc.sections = doc.sections.filter((s) => s.blocks.length);
    return doc;
  }

  const sec = (doc, key) => doc.sections.filter((s) => s.key === key);
  const live = (s) => s.blocks.filter((b) => !b.cut);
  function toText(doc) {
    const out = [doc.name, doc.tag, ...doc.contact].filter(Boolean);
    for (const s of doc.sections) {
      const bl = live(s); if (!bl.length) continue;
      out.push('', s.title.toUpperCase());
      for (const b of bl) { if (b.k === 'job' && out[out.length - 1] !== s.title.toUpperCase()) out.push(''); out.push((b.k === 'li' ? '• ' : '') + b.t + (b.r ? (b.t ? ' | ' : '') + b.r : '')); }
    }
    return out.join('\n');
  }
  const partText = (doc, keys) => doc.sections.filter((s) => keys.includes(s.key)).flatMap((s) => live(s).map((b) => b.t)).join('\n');

  // Jobs as title, employer, dates and bullets.
  function jobs(doc) {
    const out = [];
    for (const s of sec(doc, 'experience')) {
      let j = null;
      for (const b of live(s)) {
        if (b.k === 'job') { j = { heads: [b], bullets: [] }; out.push(j); }
        else if (b.k === 'sub' && j) j.heads.push(b);
        else if (j && b.k === 'li') j.bullets.push(b);
      }
    }
    for (const j of out) {
      const bits = j.heads.flatMap((h) => h.t.split(/\s+[|–—-]\s+|\s{3,}|\s+at\s+|,\s+(?![A-Z]{2}\b)/)).map((x) => x.trim()).filter(Boolean);
      j.title = bits.find((x) => TITLE.test(x)) || '';
      j.org = bits.find((x) => x !== j.title && !TITLE.test(x) && !/^(remote|hybrid|[A-Z][a-z]+(?: [A-Z][a-z]+)?, [A-Z]{2})\b/i.test(x)) || '';
      j.org = j.org.replace(/,\s*[A-Z]{2}$/, '').replace(/\.$/, '');
      const r = j.heads.map((h) => h.r).find(Boolean);
      j.dates = r || ''; j.now = /present|current|now|today|ongoing/i.test(r || '');
    }
    return out;
  }
  function yearsOf(doc, now) {
    const spans = [];
    for (const s of sec(doc, 'experience')) for (const b of s.blocks) {
      const m = b.r && b.r.match(RANGE); if (!m) continue;
      const a = when(m[1], false, now), z = when(m[2], true, now);
      if (a && z && z > a && z - a < 600) spans.push([a, z]);
    }
    spans.sort((x, y) => x[0] - y[0]);
    let total = 0, end = -1;
    for (const [a, z] of spans) { total += Math.max(0, z - Math.max(a, end)); end = Math.max(end, z); }
    return Math.round(total / 12 * 10) / 10;
  }

  // The posting's name and the resume's name for the same thing, when the resume never uses the posting's one.
  function naming(group, jd, raw) {
    const find = group.map((g) => new RegExp('(?<![A-Za-z0-9])' + quote(g).replace(/ /g, '[ -]').replace(/s$/, 's?') + '(?![A-Za-z0-9])', 'i'));
    const theirs = group.findIndex((g, i) => find[i].test(jd));
    if (theirs < 0 || find[theirs].test(raw)) return null;
    const ours = find.findIndex((x) => x.test(raw));
    return ours < 0 ? null : { theirs: group[theirs], ours: group[ours], find: find[ours] };
  }

  // ---- Score ----
  const DEGREES = [[4, 'a doctorate', /\b(ph\.?\s?d|doctorate|doctoral|doctor of)\b/i], [3, "a master's degree", /\bmaster(?:'|’)?s?\b(?! data| schedule| service)|\bm\.s\.|\bm\.?b\.?a\b|\bMS (?:in|degree)\b|\bM\.?Sc\b/i], [2, "a bachelor's degree", /\bbachelor|\bb\.s\.|\bb\.a\.|\bBS\b|\bBA (?:in|degree)\b|\bB\.?Sc\b|\bB\.?Tech\b|\bB\.?E\.? in\b|\bundergraduate degree|\bfour-year degree/i], [1, "an associate's degree", /\bassociate(?:'|’)?s? degree|\bassociate of\b/i]];
  const CERT = /\b(AWS Certified[A-Za-z :–-]*|Azure (?:Solutions Architect|Administrator|Developer|Data Engineer|AI Engineer)[A-Za-z ]*|(?:AZ|DP|AI|SC|PL|MS)-\d{3}|PMP|CAPM|CISSP|CISM|CISA|CEH|CompTIA [A-Z][a-z+]*\+?|Security\+|CCNA|CCNP|CKA|CKAD|CPA|CFA|CMA|SHRM-(?:CP|SCP)|PHR|CSM|CSPO|PMI-ACP|TOGAF|ITIL(?: v?\d| Foundation)?|Six Sigma (?:Green|Black) Belt|RN license|BLS|ACLS|CDL)(?![A-Za-z0-9])/g;

  function formatChecks(doc, raw, file) {
    const out = [], add = (ok, t, d, cost) => out.push({ ok, t, d, cost: ok ? 0 : cost });
    const has = (k) => sec(doc, k).length > 0, words = raw.split(/\s+/).filter(Boolean).length;
    const lis = doc.sections.filter((s) => s.key === 'experience').flatMap((s) => s.blocks.filter((b) => b.k === 'li'));
    add(EMAIL.test(raw), EMAIL.test(raw) ? 'Email address found' : 'No email address found', 'Put it as plain text in the body, not in a page header or footer. Many systems skip those.', 12);
    add(PHONE.test(raw), PHONE.test(raw) ? 'Phone number found' : 'No phone number found', 'Add it next to your email address.', 8);
    for (const [k, n] of [['experience', 'Work Experience'], ['education', 'Education'], ['skills', 'Skills']]) add(has(k), has(k) ? n + ' section found' : 'No ' + n + ' heading found', 'Use the plain heading "' + n + '" on its own line so the system files the text correctly.', k === 'experience' ? 18 : 10);
    if (has('experience')) {
      const dated = sec(doc, 'experience').some((s) => s.blocks.some((b) => b.r));
      add(dated, dated ? 'Job dates can be read' : 'Job dates could not be read', 'Write dates like "Jan 2021 – Present" on the same line as the job.', 12);
      add(lis.length > 0, lis.length ? 'Experience uses bullet points' : 'No bullet points under your jobs', 'Break each job into short bullets that start with a verb.', 8);
    }
    const odd = [...new Set(raw.match(/[☀-➿-■-◿\u{1f000}-\u{1faff}]/gu) || [])].filter((c) => !'●■□▪◦►✓✔➢➤'.includes(c));
    add(!odd.length, odd.length ? 'Icons or symbols found' : 'No icons or unusual symbols', 'Replace icons with words such as "Phone" and "Email". Systems often read them as broken characters.', 6);
    const long = lis.filter((b) => b.t.split(/\s+/).length > 45).length;
    add(!long, long ? long + (long === 1 ? ' bullet is' : ' bullets are') + ' longer than 45 words' : 'Bullets are a readable length', 'Split long bullets so each one makes a single point.', 4);
    add(words >= 180 && words <= 1500, words < 180 ? 'The resume is very short (' + words + ' words)' : words > 1500 ? 'The resume is very long (' + words + ' words)' : 'Length is reasonable (' + words + ' words)', words < 180 ? 'There may be too little text to match against a job.' : 'Cut older or unrelated details.', 5);
    if (file) {
      if (file.columns !== undefined) add(!file.columns, file.columns ? 'The page looks like it has columns' : 'Single-column layout', 'Use one column. Systems can read across columns and mix up the text.', 14);
      if (file.tables !== undefined) add(!file.tables, file.tables ? 'The file uses tables' : 'No tables', 'Move the text out of tables. Some systems skip or scramble them.', 12);
      add(!file.images, file.images ? 'The file has pictures' : 'No pictures', 'Text inside a picture cannot be read. Remove photos, logos and skill bars.', 8);
    }
    return out;
  }

  const pct = (n) => Math.round(Math.max(0, Math.min(1, n)) * 100);
  function analyze({ jd, jobTitle, company, resume, file, doc, now = new Date() }) {
    const { lines, terms } = findTerms(jd, jobTitle, company);
    doc = doc || readResume(resume, !!file && file.unwrapped);
    const raw = resume, work = partText(doc, ['experience', 'projects']);
    for (const t of terms) { t.have = t.find(raw).length > 0; t.near = !t.have && !!t.rel && t.rel(raw).length > 0; t.proven = t.find(work).length > 0 || (!!t.rel && t.rel(work).length > 0); }
    // A different name for the same thing (K8s for Kubernetes) counts in part, because many systems match the exact words.
    for (const g of SAME) { const n = naming(g, jd, raw); if (n) for (const t of terms) if (t.have && t.find(n.ours).length && t.find(n.theirs).length) { t.have = false; t.near = t.alias = true; t.proven = t.proven || t.find(work).length > 0; } }
    const sum = (list, f) => list.reduce((n, t) => n + t.weight * f(t), 0), total = sum(terms, () => 1);
    const got = (t) => (t.have ? 1 : t.near ? 0.7 : 0);
    const hard = terms.filter((t) => t.kind === 'hard'), must = hard.filter((t) => t.zone === 'required'), pool = must.length >= 3 ? must : hard;
    const parts = [];
    parts.push({ key: 'keywords', name: 'Keyword match', weight: 35, score: total ? pct(sum(terms, got) / total) : null, note: terms.filter((t) => t.have || t.near).length + ' of ' + terms.length + ' keywords found' });
    parts.push({ key: 'skills', name: must.length >= 3 ? 'Required skills' : 'Skills', weight: 20, score: pool.length ? pct(sum(pool, got) / sum(pool, () => 1)) : null, note: pool.filter((t) => t.have || t.near).length + ' of ' + pool.length + ' skills found' });

    // Experience: years, title, and how many matched skills show up in real work rather than only in a list
    const scope = lines.filter((l) => l.zone !== 'noise').map((l) => l.t).join('\n');
    let need = 0;
    for (const m of scope.matchAll(/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)(?:'|’)?\s*(?:of\b|in\b|experience|working|with|professional|relevant|hands|\+)/gi)) if (+m[1] <= 25) need = Math.max(need, +m[1]);
    const years = yearsOf(doc, now), js = jobs(doc);
    const core = (s) => s.toLowerCase().replace(/\b(senior|sr|junior|jr|lead|staff|principal|i{1,3}|iv|the|of|and|a)\b/g, ' ').split(/[^a-z+#]+/).filter((w) => w.length > 1).map((w) => w.replace(/s$/, ''));
    const want = [...new Set(core(jobTitle || ''))], mine = new Set(core(js.map((j) => j.title).join(' ') + ' ' + doc.tag));
    const titleHit = want.length ? want.filter((w) => mine.has(w)).length / want.length : null;
    const matched = hard.filter((t) => t.have || t.near), proof = hard.length ? Math.min(1, matched.filter((t) => t.proven).length / (hard.length * 0.7)) : null;
    const bits = [[need ? (years ? Math.min(1, years / need) : 0) : null, 0.4], [titleHit, 0.25], [proof, 0.35]].filter((b) => b[0] !== null);
    parts.push({ key: 'experience', name: 'Experience', weight: 20, score: bits.length ? pct(bits.reduce((n, b) => n + b[0] * b[1], 0) / bits.reduce((n, b) => n + b[1], 0)) : null, note: need ? need + '+ years asked, about ' + years + ' found' : years ? 'About ' + years + ' years found' : 'No job dates found' });

    // Qualifications: degree and certifications. The lowest degree the posting names is the one that counts.
    const eduText = partText(doc, ['education']) || raw;
    const asked = DEGREES.filter((d) => d[2].test(scope)).pop(), held = DEGREES.find((d) => d[2].test(eduText));
    const certs = [...new Set((scope.match(CERT) || []).map((c) => c.trim()))], certHit = certs.filter((c) => raw.toLowerCase().includes(c.toLowerCase()));
    const q = [];
    if (asked) q.push(held && held[0] >= asked[0] ? 1 : /equivalent (?:work |practical |professional )?experience/i.test(scope) && years >= 4 ? 0.7 : 0);
    if (certs.length) q.push(certHit.length / certs.length);
    parts.push({ key: 'qualifications', name: 'Qualifications', weight: 10, score: q.length ? pct(q.reduce((a, b) => a + b, 0) / q.length) : null, note: q.length ? [asked && 'Asks for ' + asked[1], certs.length && certHit.length + ' of ' + certs.length + ' certifications'].filter(Boolean).join(', ') : 'The posting names no degree or certification' });

    const format = formatChecks(doc, raw, file);
    parts.push({ key: 'format', name: 'ATS formatting', weight: 15, score: Math.max(0, 100 - format.reduce((n, f) => n + f.cost, 0)), note: format.filter((f) => !f.ok).length ? format.filter((f) => !f.ok).length + ' to fix' : 'No issues found' });
    const used = parts.filter((p) => p.score !== null);
    const score = Math.round(used.reduce((n, p) => n + p.score * p.weight, 0) / used.reduce((n, p) => n + p.weight, 0));

    const align = [];
    align.push({ t: 'Years of experience', job: need ? need + '+ years' : 'Not stated', you: years ? 'About ' + years + ' years, from your job dates' : 'Could not be worked out', ok: !need ? null : years >= need });
    if (jobTitle) align.push({ t: 'Job title', job: jobTitle, you: js.map((j) => j.title).filter(Boolean).slice(0, 3).join('; ') || 'No job titles recognised', ok: titleHit >= 0.6 });
    align.push({ t: 'Education', job: asked ? asked[1][0].toUpperCase() + asked[1].slice(1) : 'Not stated', you: held ? held[1][0].toUpperCase() + held[1].slice(1) : 'No degree recognised', ok: asked ? !!held && held[0] >= asked[0] : null });
    if (certs.length) align.push({ t: 'Certifications', job: certs.join(', '), you: certHit.join(', ') || 'None of these found', ok: certHit.length === certs.length });
    align.push({ t: 'Skills shown in your work', job: matched.length + ' matched skills', you: matched.filter((t) => t.proven).length + ' appear in your jobs or projects, the rest only in a list', ok: matched.length ? matched.filter((t) => t.proven).length / matched.length >= 0.6 : null });

    const tips = [], bul = js.flatMap((j) => j.bullets);
    const miss = terms.filter((t) => !t.have && t.kind === 'hard'), missMust = miss.filter((t) => t.zone === 'required' && !t.near);
    if (missMust.length) tips.push(['High', 'Cover the required skills you have but did not mention: ' + missMust.slice(0, 6).map((t) => t.label).join(', ') + '. Leave out any you do not have.']);
    const near = terms.filter((t) => t.near);
    if (near.length) tips.push(['High', 'Use the posting\'s own words. It says ' + near.slice(0, 4).map((t) => t.label).join(', ') + ', and your resume only has other names or related tools.']);
    const listed = matched.filter((t) => !t.proven).slice(0, 5);
    if (listed.length) tips.push(['Medium', 'Show where you used ' + listed.map((t) => t.label).join(', ') + '. So far your job and project bullets do not mention ' + (listed.length > 1 ? 'them' : 'it') + '.']);
    if (need && years < need) tips.push(['Medium', 'The posting asks for ' + need + '+ years and your dates add up to about ' + years + '. Check that every relevant job has its dates, and lead with your closest experience.']);
    if (jobTitle && titleHit < 0.6) tips.push(['Medium', 'None of your job titles is close to "' + jobTitle + '". Use the summary to explain how your work relates to it.']);
    const flatB = bul.filter((b) => !/\d/.test(b.t));
    if (bul.length && flatB.length / bul.length > 0.5) tips.push(['Medium', flatB.length + ' of ' + bul.length + ' bullets have no number. Add real results where you have them, such as time saved, cost, users or team size.']);
    const weak = bul.filter((b) => /^(?:i |was |were )?(responsible for|worked on|helped|assisted|involved in|participated|duties|tasked)/i.test(b.t));
    if (weak.length) tips.push(['Medium', weak.length + (weak.length === 1 ? ' bullet starts' : ' bullets start') + ' with a weak phrase such as "' + weak[0].t.split(/\s+/).slice(0, 3).join(' ') + '". Start with what you did.']);
    if (!sec(doc, 'summary').length) tips.push(['Medium', 'Add a two or three sentence summary at the top that names your role, your years and your closest skills.']);
    for (const f of format.filter((x) => !x.ok).sort((a, b) => b.cost - a.cost)) tips.push([f.cost >= 10 ? 'High' : 'Low', f.t + '. ' + f.d]);
    tips.sort((a, b) => ['High', 'Medium', 'Low'].indexOf(a[0]) - ['High', 'Medium', 'Low'].indexOf(b[0]));
    return { score, parts, terms, certs: certs.filter((c) => !certHit.includes(c)), align, format, tips, years, need, doc, jobs: js };
  }

  // ---- Rewriting ----
  const ODD = { leading: 'led', building: 'built', writing: 'wrote', running: 'ran', overseeing: 'oversaw', driving: 'drove', teaching: 'taught', setting: 'set', bringing: 'brought', selling: 'sold', supplying: 'supplied' };
  const SAFE = new Set('managing developing designing implementing creating maintaining coordinating analyzing delivering launching automating migrating deploying configuring integrating optimizing improving supervising mentoring reviewing conducting preparing processing documenting monitoring supporting troubleshooting resolving negotiating presenting organizing scheduling producing directing establishing defining architecting administering facilitating collecting gathering evaluating assessing collaborating providing ensuring performing handling installing planning modernizing streamlining'.split(' '));
  const past = (g) => ODD[g] || (g === 'troubleshooting' ? 'troubleshot' : g.replace(/ing$/, 'ed'));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function polish(t) {
    let s = t.replace(/\s+/g, ' ').trim().replace(/^I (?=was |am |have been |\w+ed |led |built |ran |wrote )/i, '');
    const lead = s.match(/^(?:was |am |have been )?(?:primarily |mainly |solely |also )?(?:responsible for|in charge of|tasked with|accountable for)(?: the)? /i);
    if (lead) {
      const rest = s.slice(lead[0].length), chain = rest.match(/^([a-z]+ing)((?:,? (?:and |& )?|, )[a-z]+ing)*(?= )/i);
      if (chain) {
        const g = chain[0].match(/[a-z]+ing/gi), ok = (w) => SAFE.has(w.toLowerCase()) || ODD[w.toLowerCase()];
        if (ok(g[0])) {
          // Stop at the first word that is not a known verb: "managing and accounting" must not become "accounted".
          let go = true;
          s = chain[0].replace(/[a-z]+ing/gi, (w) => { go = go && !!ok(w); return go ? past(w.toLowerCase()) : w; }) + rest.slice(chain[0].length);
          if (!go) s = t.trim();
        }
      }
    }
    s = s.replace(/\bin order to\b/gi, 'to').replace(/\butili[sz]ed\b/gi, (m) => (m[0] === 'U' ? 'Used' : 'used')).replace(/\butili[sz]ing\b/gi, (m) => (m[0] === 'U' ? 'Using' : 'using')).replace(/\butili[sz]e\b/gi, (m) => (m[0] === 'U' ? 'Use' : 'use'))
      .replace(/\bsuccessfully /gi, '').replace(/,? etc\.?(?=$|[ .,;])/gi, '').replace(/\bhelped to\b/gi, (m) => (m[0] === 'H' ? 'Helped' : 'helped')).replace(/\bdue to the fact that\b/gi, 'because').replace(/\s+([.,;])/g, '$1').replace(/\.\.$/, '.');
    return cap(s);
  }
  const plainKey = (s) => s.toLowerCase().replace(/[^a-z0-9%$+#]/g, '');
  const joinAnd = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  // Inside a sentence, ordinary words lose their capital and product names keep it.
  const shown = (t) => (/^[A-Z][a-z]+(?:[- ][a-z]+)+$/.test(t.label) || /^(?:Reporting|Monitoring|Networking|Dashboards|Forecasting|Statistics|Debugging|Accounting|Auditing|Compliance|Procurement|Logistics|Manufacturing|Recruiting|Onboarding|Payroll|Virtualization|Observability|Cybersecurity|Accessibility|Prototyping|Wireframing|Bookkeeping|Copywriting|Underwriting|Presales|Embeddings|Microservices|Serverless)$/.test(t.label) ? t.label.toLowerCase() : t.label);
  // "Azure" adds nothing next to "Azure Data Factory".
  const prose = (list) => list.filter((t) => !list.some((x) => x !== t && x.label.startsWith(t.label + ' '))).map(shown);

  function worth(text, terms) { return terms.reduce((n, t) => n + (t.find(text).length ? t.weight : 0), 0) + (/\d/.test(text) ? 1.5 : 0); }
  const splitItems = (s) => { const out = ['']; let d = 0; for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (/[,;|•·]/.test(c) && d <= 0) out.push(''); else out[out.length - 1] += c; } return out.map((x) => x.trim().replace(/\.$/, '')).filter(Boolean); };

  function optimize({ doc, terms, jd, jobTitle, years, confirmed = [], certs = [] }) {
    const src = JSON.parse(JSON.stringify(doc)), changes = [], note = (type, title, before, after, id) => changes.push({ n: changes.length, type, title, before, after, id });
    const raw = toText(src), hard = terms.filter((t) => t.kind === 'hard');

    // Headings an ATS knows, in the order it expects
    for (const s of src.sections) if (s.raw && plainKey(s.raw) !== plainKey(s.title)) note('Structure', 'Renamed a heading', s.raw, s.title);
    const merged = [];
    for (const s of src.sections) { const same = s.key !== 'other' && merged.find((m) => m.key === s.key); if (same) same.blocks.push(...s.blocks); else merged.push(s); }
    const was = merged.map((s) => s.title), eduFirst = years < 2 && merged.findIndex((s) => s.key === 'education') < merged.findIndex((s) => s.key === 'experience');
    const order = eduFirst ? ['summary', 'education', 'skills', 'experience', 'projects', 'certs', 'other'] : ['summary', 'skills', 'experience', 'projects', 'education', 'certs', 'other'];
    src.sections = merged.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));

    // Bullets: direct wording, then the most relevant first inside each job
    let moved = 0;
    for (const s of src.sections) {
      if (!['experience', 'projects', 'summary', 'other'].includes(s.key)) continue;
      for (const b of s.blocks) if (b.k === 'li' || (b.k === 'p' && s.key !== 'summary')) {
        const p = polish(b.t);
        if (plainKey(p) !== plainKey(b.t)) note('Wording', 'Tightened a bullet', b.t, p, b.id);
        b.t = p;
      }
      if (s.key !== 'experience') continue;
      const out = []; let run = [];
      const flush = () => { const r = run.map((b, i) => ({ b, i, w: worth(b.t, hard) })).sort((x, y) => y.w - x.w || x.i - y.i); if (r.some((x, i) => x.i !== i)) moved++; out.push(...r.map((x) => x.b)); run = []; };
      for (const b of s.blocks) if (b.k === 'li') run.push(b); else { flush(); out.push(b); }
      flush(); s.blocks = out;
    }
    if (moved) note('Order', 'Moved the most relevant bullets to the top in ' + moved + (moved === 1 ? ' job' : ' jobs'), '', 'Nothing was removed by this step.');

    // The posting's own name for something the resume calls by an exact equivalent
    for (const group of SAME) {
      const n = naming(group, jd, raw); if (!n) continue;
      for (const s of src.sections.filter((x) => x.key !== 'skills' && x.key !== 'certs' && x.key !== 'education')) {
        const b = s.blocks.find((x) => (x.k === 'li' || x.k === 'p') && n.find.test(x.t)); if (!b) continue;
        const after = b.t.replace(n.find, (m) => n.theirs + ' (' + m + ')');
        note('Keyword', 'Used the posting\'s name for ' + n.theirs, b.t, after, b.id); b.t = after; break;
      }
      for (const b of sec(src, 'skills').flatMap((s) => s.blocks)) b.t = b.t.replace(n.find, (m) => n.theirs + ' (' + m + ')');
    }

    // Skills: what the job asks for first, plus skills the resume proves elsewhere or the person confirmed
    const body = partText(src, ['experience', 'projects', 'summary', 'certs']);
    let sk = sec(src, 'skills')[0];
    const before = sk ? sk.blocks.map((b) => b.t).join('\n') : '';
    const inSkills = (t) => t.find(before).length > 0;
    // A related tool proves the wider skill: Terraform is infrastructure as code.
    const wider = hard.filter((t) => t.rel && !t.find(raw).length && t.rel(raw).length).map((t) => t.label + ' (' + t.rel(raw)[0] + ')');
    const extra = [...hard.filter((t) => !inSkills(t) && !t.generic && t.find(body).length).map((t) => t.label), ...wider];
    const isCert = (c) => certs.includes(c), said = confirmed.filter((c) => !isCert(c) && !wider.some((w) => w.startsWith(c + ' (')) && !(terms.find((t) => t.label === c) || { find: () => [] }).find(before).length);
    const rank = (item) => hard.reduce((n, t) => n + (t.find(item).length ? t.weight : 0), 0);
    if (sk) {
      const labelled = sk.blocks.some((b) => /^[^,:]{2,40}:\s*\S/.test(b.t)), flat = [];
      const sorted = (items) => items.map((x, i) => ({ x, i, w: rank(x) })).sort((a, b) => b.w - a.w || a.i - b.i).map((o) => o.x);
      for (const b of sk.blocks) {
        const m = b.t.match(/^([^,:]{2,40}):\s*(\S.*)$/s);
        if (m) b.t = m[1] + ': ' + sorted(splitItems(m[2])).join(', ');
        else if (b.t.split(/\s+/).length > 9 && !/[,;|•·]/.test(b.t)) b.k = 'li';
        else { flat.push(...splitItems(b.t)); b.gone = true; }
      }
      sk.blocks = sk.blocks.filter((b) => !b.gone);
      const pool = [...new Set([...flat, ...extra, ...said])];
      if (pool.length) { const line = block('skill', (labelled ? 'Other: ' : '') + sorted(pool).join(', ')); labelled ? sk.blocks.push(line) : sk.blocks.unshift(line); }
    } else {
      const all = LEX.filter((e) => e.kind === 'hard' && e.find(body).length).map((e) => e.label);
      const list = [...new Set([...hard.filter((t) => !t.generic && t.find(body).length).map((t) => t.label), ...wider, ...said, ...all])].slice(0, 26);
      if (list.length) { sk = { key: 'skills', title: 'Skills', raw: '', blocks: [block('skill', list.join(', '))] }; src.sections.splice(src.sections.findIndex((s) => s.key !== 'summary') < 0 ? src.sections.length : src.sections.findIndex((s) => s.key !== 'summary'), 0, sk); }
    }
    if (sk) {
      const after = sk.blocks.map((b) => b.t).join('\n');
      if (after !== before) note('Skills', before ? 'Put the skills this job asks for first' + (extra.length ? ' and added ones already shown in your work: ' + extra.join(', ') : '') : 'Added a Skills section from your own experience', before, after);
      if (said.length) note('Keyword', 'Added skills you confirmed', '', said.join(', '));
    }

    const held = confirmed.filter(isCert);
    if (held.length) { held.forEach((c) => setSkill(src, c, true, true)); note('Keyword', 'Added certifications you confirmed', '', held.join(', ')); }

    // Summary: keep the person's own sentences, add one that points at proven skills
    const work = partText(src, ['experience', 'projects']), js = jobs(src);
    const proven = hard.filter((t) => !t.generic && t.find(work).length);
    let sm = sec(src, 'summary')[0];
    if (sm) {
      const b = sm.blocks[0], old = b.t;
      let t = polish(b.t.replace(/^I(?:['’]m| am) an? /i, '').replace(/^I have /i, 'Has '));
      if (!/[.!?]$/.test(t)) t += '.';
      const add = prose(proven.filter((p) => !p.find(sm.blocks.map((x) => x.t).join(' ')).length)).slice(0, 4);
      if (add.length && !/Relevant experience includes/.test(t)) t += ' Relevant experience includes ' + joinAnd(add) + '.';
      if (plainKey(t) !== plainKey(old)) { b.t = t; note('Summary', 'Pointed the summary at this job', old, t, b.id); }
    } else if (js.length || proven.length) {
      const title = js[0] && js[0].title, y = Math.floor(years), names = prose(proven), a = names.slice(0, 3), z = names.slice(3, 7);
      let t = (title || 'Professional') + (y >= 1 ? ' with ' + y + (y === 1 ? ' year' : '+ years') + ' of experience' + (a.length ? ', including work with ' + joinAnd(a) : '') : a.length ? ' with experience in ' + joinAnd(a) : '') + '.';
      if (z.length) t += ' Also experienced with ' + joinAnd(z) + '.';
      const b = block('p', t); src.sections.unshift({ key: 'summary', title: 'Professional Summary', raw: '', blocks: [b] });
      note('Summary', 'Wrote a summary from your own job history', '', t, b.id);
    }
    const now = src.sections.map((s) => s.title).filter((t) => was.includes(t));
    if (now.join() !== was.join()) note('Structure', 'Put sections in the usual order', was.join(', '), now.join(', '));
    return { doc: src, changes };
  }

  // Add or remove one skill or certification the person confirmed, without touching the rest.
  function setSkill(doc, label, on, cert) {
    const key = cert ? 'certs' : 'skills';
    let s = sec(doc, key)[0];
    if (!s) { if (!on) return; s = { key, title: cert ? 'Certifications' : 'Skills', raw: '', blocks: [] }; const at = doc.sections.findIndex((x) => (cert ? x.key === 'other' : x.key !== 'summary')); doc.sections.splice(at < 0 ? doc.sections.length : at, 0, s); }
    if (cert) { s.blocks = s.blocks.filter((b) => b.t !== label); if (on) s.blocks.push({ ...block('p', label), keep: true }); } else {
      for (const b of s.blocks) if (b.k === 'skill') { const m = b.t.match(/^([^,:]{2,40}:\s*)?(.*)$/s), items = splitItems(m[2]); if (items.includes(label)) b.t = items.length > 1 ? (m[1] || '') + items.filter((x) => x !== label).join(', ') : ''; }
      s.blocks = s.blocks.filter((b) => b.t);
      if (on) { const lines = s.blocks.filter((b) => b.k === 'skill'), plain = lines.find((b) => /^Other:/.test(b.t)) || lines.find((b) => !/^[^,:]{2,40}:/.test(b.t)); if (plain) plain.t += ', ' + label; else s.blocks.push(block('skill', (lines.length ? 'Other: ' : '') + label)); }
    }
    doc.sections = doc.sections.filter((x) => x.blocks.length);
  }

  // Names and numbers in new text that the source text does not have. Used to hold back anything an AI made up.
  function unsupported(text, source) {
    const bad = new Set(), nums = (s) => (s.match(/\d[\d,]*(?:\.\d+)?/g) || []).map((n) => n.replace(/,/g, ''));
    const have = new Set(nums(source)), low = source.toLowerCase();
    nums(text).forEach((n) => { if (!have.has(n)) bad.add(n); });
    for (const e of LEX) if (e.kind === 'hard') { const h = e.find(text); if (h.length && !e.find(source).length) bad.add(h[0]); }
    for (const m of text.matchAll(/(?<![A-Za-z0-9])(?:[A-Z][A-Z0-9&+#]{1,}|(?<=[a-z,] )[A-Z][a-zA-Z0-9]+)(?![A-Za-z0-9])/g)) if (!low.includes(m[0].toLowerCase())) bad.add(m[0]);
    return [...bad];
  }

  // ---- Cover letter ----
  const PASTTENSE = /^(?:\w+ed|led|built|ran|wrote|oversaw|drove|taught|set|brought|sold|won|grew|cut|made|took|gave|kept|held|began|chose|spoke|found|rebuilt|rewrote|spearheaded)$/i;
  const PRESENT = /^(?:lead|manage|build|design|develop|own|drive|direct|run|create|deliver|support|architect|maintain|implement|coordinate|oversee|advise|guide|write|teach|analyze|automate|partner|work|provide|define|mentor)$/i;
  function letter({ doc, terms, jobTitle, company, years, variant = 0, now = new Date() }) {
    const js = jobs(doc), hard = terms.filter((t) => t.kind === 'hard' && !t.generic), work = partText(doc, ['experience', 'projects']), all = toText(doc);
    const proven = hard.filter((t) => t.find(work).length), listed = hard.filter((t) => !proven.includes(t) && t.find(all).length);
    const skills = prose(proven.length >= 2 ? proven : [...proven, ...listed]), pick = (a) => a[variant % a.length];
    const role = jobTitle || 'open', at = company ? ' at ' + company : '', them = company || 'your team', y = Math.floor(years), me = js[0] || {};
    const who = me.title ? (me.now ? 'I currently work as ' : 'I most recently worked as ') + (/^[aeiou]/i.test(me.title) ? 'an ' : 'a ') + me.title + (me.org ? ' at ' + me.org : '') : '';
    const span = y >= 2 ? y + ' years of experience' : 'my experience';
    const top3 = skills.slice(0, 3), open = pick([
      'I am writing to apply for the ' + role + ' position' + at + '. ' + (who ? who + ', and I bring ' + span + (top3.length ? ' that includes ' + joinAnd(top3) : '') + '.' : 'I bring ' + span + (top3.length ? ' that includes ' + joinAnd(top3) : '') + '.'),
      'Please accept my application for the ' + role + ' role' + at + '. ' + (top3.length ? 'Your posting asks for ' + joinAnd(top3) + ', and my background covers ' + (top3.length > 1 ? 'each of them' : 'it') + '. ' : '') + (who ? who + '.' : ''),
      'The ' + role + ' opening' + at + ' is a close match for the work I do. ' + (who ? who + ', with ' + span + (y >= 2 ? ' in total' : ' to date') + '.' : 'I bring ' + span + '.'),
    ]).trim();
    const pool = js.slice(0, 5).flatMap((j, i) => j.bullets.map((b) => ({ j, t: polish(b.t).replace(/\.$/, ''), w: worth(b.t, terms) - i * 0.7 + (/\d/.test(b.t) ? 2 : 0) }))).filter((x) => { const n = x.t.split(/\s+/).length; return n >= 6 && n <= 45; }).sort((a, b) => b.w - a.w);
    const two = [...new Set([[0, 1], [0, 2], [1, 2], [0, 3]][variant % 4].map((i) => pool[i] || pool[0]).filter(Boolean))];
    const tell = (x, first) => {
      const w = x.t.split(/\s+/)[0], where = x.j.org ? (first ? 'At ' : 'While at ') + x.j.org + ', ' : 'In ' + (x.j.title ? 'my role as ' + x.j.title : 'a previous role') + ', ';
      const s = x.t.charAt(0).toLowerCase() + x.t.slice(1);
      if (PASTTENSE.test(w) || (PRESENT.test(w) && x.j.now)) return where + 'I ' + s + '.';
      return (x.j.org ? 'My work at ' + x.j.org : 'My work') + ' included the following: ' + x.t + '.';
    };
    let mid = '';
    if (two.length) { mid = tell(two[0], true); if (two[1]) mid += ' ' + (two[1].j === two[0].j && PASTTENSE.test(two[1].t.split(/\s+/)[0]) ? 'In the same role, I ' + two[1].t.charAt(0).toLowerCase() + two[1].t.slice(1) + '.' : tell(two[1], false)); }
    const studied = (t) => {
      const d = t.split(/\s*[|,–—(]\s*|\s{3,}/)[0].trim();
      return /^(?:bachelor|master|associate|doctor|mba|ph)/i.test(d) && !/expected|in progress|candidate|pursuing|present/i.test(t) ? 'I hold ' + (/^(?:associate|mba)/i.test(d) ? 'an ' : 'a ') + d + '.' : 'My education includes ' + t.split(/\s+\|\s+/)[0].replace(/\.$/, '') + '.';
    };
    const more = skills.slice(3, 8), edu = sec(doc, 'education').flatMap(live).find((b) => DEGREES.some((d) => d[2].test(b.t)));
    const certTerms = sec(doc, 'certs').flatMap(live).map((b) => b.t.split(/\s+[|–—]\s+/)[0].replace(/\.$/, '')).filter((t) => t.length < 70).sort((a, b) => worth(b, terms) - worth(a, terms)).slice(0, 2);
    const third = [more.length ? 'I have also worked with ' + joinAnd(more) + (more.length > 1 ? ', which your posting mentions.' : ', which your posting also mentions.') : '',
      edu ? studied(edu.t) : '', certTerms.length ? 'My certifications include ' + joinAnd(certTerms) + '.' : ''].filter(Boolean).join(' ');
    const close = pick([
      'I would welcome the chance to talk about how this experience could help ' + them + '. Thank you for your time and consideration.',
      'I would be glad to go through this work in more detail and to learn more about what ' + them + ' needs from this role. Thank you for considering my application.',
      'Thank you for reading my application. I look forward to the chance to discuss the role and what I could contribute to ' + them + '.',
    ]);
    const date = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    return [[doc.name, ...doc.contact].filter(Boolean).join('\n'), date, 'Dear ' + (company ? company + ' Hiring Team' : 'Hiring Manager') + ',', open, mid, third, close, 'Sincerely,\n' + (doc.name || '[Your name]')].filter(Boolean).join('\n\n');
  }

  // ---- Page layout ----
  // The PDF, the Word file and the page count all use this, so they agree. Sizes are in points on US Letter.
  const PAGE = { w: 612, h: 792 };
  // Standard PDF fonts cover Western European text only.
  const MAP = { '‐': '-', '‑': '-', '−': '-', '→': '->', '←': '<-', '≥': '>=', '≤': '<=', '≈': '~', '●': '•', '▪': '•', '◦': '•', '✓': '', '✔': '', ' ': ' ', '\t': ' ' };
  const WIN = new Set([...'€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ']);
  const safe = (s) => [...s].map((c) => { if (c in MAP) return MAP[c]; const n = c.codePointAt(0); if ((n >= 32 && n < 127) || (n > 160 && n < 256) || WIN.has(c)) return c; const d = c.normalize('NFD')[0]; return d !== c && d.charCodeAt(0) < 256 ? d : ({ 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'ı': 'i' }[c] || ''); }).join('');
  const lostText = (s) => /[\p{L}]/u.test([...s].filter((c) => !safe(c) && /\p{L}/u.test(c)).join(''));

  // width(text, style) gives the width at size 1. style is '', 'bold' or 'italic'.
  function layout(items, o, width) {
    const ops = [], inner = PAGE.w - 2 * o.margin, bottom = PAGE.h - o.margin;
    let y = o.margin, page = 1;
    const cache = layout.cache, wid = (t, st) => { const k = st + '|' + t; let v = cache.get(k); if (v === undefined) { v = width(t, st); cache.set(k, v); } return v; };
    const wrap = (runs, size, max, firstMax) => {
      const lines = [[]]; let x = 0, lim = firstMax || max;
      for (const run of runs) for (let w of safe(run.t).split(/\s+/).filter(Boolean)) {
        let ww = wid(w, run.s) * size; const sp = x ? wid(' ', run.s) * size : 0;
        if (x && x + sp + ww > lim) { lines.push([]); x = 0; lim = max; }
        while (ww > lim) { let n = w.length; while (n > 1 && wid(w.slice(0, n), run.s) * size > lim) n--; lines[lines.length - 1].push({ t: w.slice(0, n), s: run.s, x: 0 }); lines.push([]); w = w.slice(n); ww = wid(w, run.s) * size; x = 0; }
        const gap = x ? wid(' ', run.s) * size : 0, line = lines[lines.length - 1], prev = line[line.length - 1];
        if (prev && prev.s === run.s) prev.t += ' ' + w; else line.push({ t: w, s: run.s, x: x + gap });
        x += gap + ww;
      }
      return lines;
    };
    const made = items.map((b) => {
      const size = (b.k === 'name' ? 1.8 : b.k === 'tag' ? 1.1 : b.k === 'h' ? 1.12 : 1) * o.fs, lh = size * o.lh;
      const st = b.k === 'name' || b.k === 'tag' || b.k === 'h' || b.k === 'job' ? 'bold' : b.k === 'sub' ? 'italic' : '';
      const indent = b.k === 'li' ? o.fs * 1.15 : 0, rw = b.r ? wid(safe(b.r), '') * o.fs + 12 : 0;
      const m = b.k === 'skill' && b.t.match(/^([^,:]{2,40}:)\s*(.*)$/s);
      const runs = m ? [{ t: m[1], s: 'bold' }, { t: m[2], s: '' }] : [{ t: b.t, s: st }];
      const pad = { name: 0, tag: 1, contact: 1, h: o.gap * 9, job: o.gap * 5, sub: 0, p: o.gap * 2, li: o.gap * 1.6, skill: o.gap * 1.6, para: o.gap * 9 }[b.k] || 0;
      return { b, size, lh, indent, pad, lines: wrap(runs, size, inner - indent, inner - indent - rw), after: b.k === 'h' ? o.gap * 3 : 0 };
    });
    made.forEach((m, i) => {
      const prev = i && made[i - 1].b.k;
      let pad = m.pad; if (prev === 'h') pad = 0; if (i === 0) pad = 0;
      // Keep a heading or job title with the lines under it
      let keep = 0;
      for (let n = i; n < made.length; n++) { keep += (n === i ? pad : made[n].pad) + made[n].after + made[n].lh * (['h', 'job', 'sub'].includes(made[n].b.k) ? made[n].lines.length : Math.min(2, made[n].lines.length)); if (!['h', 'job', 'sub'].includes(made[n].b.k)) break; }
      if (y > o.margin && y + keep > bottom && keep < bottom - o.margin) { page++; y = o.margin; pad = 0; }
      y += pad;
      m.lines.forEach((line, n) => {
        if (y + m.lh > bottom + 0.5) { page++; y = o.margin; }
        const base = y + m.lh * 0.5 + m.size * 0.35;
        if (m.b.k === 'li' && n === 0) ops.push({ page, x: o.margin + o.fs * 0.3, y: base, t: '•', s: '', size: m.size });
        for (const r of line) ops.push({ page, x: o.margin + m.indent + r.x, y: base, t: r.t, s: r.s, size: m.size, k: m.b.k });
        if (n === 0 && m.b.r) { const t = safe(m.b.r); ops.push({ page, x: PAGE.w - o.margin - wid(t, '') * o.fs, y: base, t, s: '', size: o.fs }); }
        y += m.lh;
      });
      if (m.b.k === 'h') { ops.push({ page, rule: true, x: o.margin, x2: PAGE.w - o.margin, y: y + 1 }); y += m.after; }
    });
    return { pages: page, fill: page - 1 + (y - o.margin) / (bottom - o.margin), ops };
  }
  layout.cache = new Map();

  function flat(doc) {
    const out = [];
    if (doc.name) out.push({ k: 'name', t: doc.name });
    if (doc.tag) out.push({ k: 'tag', t: doc.tag });
    doc.contact.forEach((t) => t && out.push({ k: 'contact', t }));
    for (const s of doc.sections) { const l = live(s).filter((b) => b.t || b.r); if (l.length) { out.push({ k: 'h', t: s.title }); out.push(...l); } }
    return out;
  }
  // From roomy to tight. The last one is only used when there is nothing left to shorten.
  const STEPS = [[11, 61, 1.3, 1.25], [11, 54, 1.25, 1.1], [10.5, 54, 1.25, 1], [10.5, 50, 1.2, 0.9], [10, 47, 1.2, 0.85], [10, 43, 1.16, 0.7], [9.5, 36, 1.13, 0.55]].map(([fs, margin, lh, gap]) => ({ fs, margin, lh, gap }));
  // The Word file can wrap a little differently, so leave a line or two spare at the end of the last page.
  const fits = (doc, step, limit, width) => layout(flat(doc), STEPS[step], width).fill <= limit - 0.03;

  // Pick the roomiest style that fits the page limit. If none does, leave out the least relevant bullets first.
  function fit(doc, limit, terms, width, trim) {
    const best = (last) => { for (let i = 0; i <= last; i++) if (fits(doc, i, limit, width)) return i; return -1; };
    const usual = STEPS.length - 2, cuts = [];
    let step = best(usual);
    if (step < 0 && trim) {
      const hard = terms.filter((t) => t.kind === 'hard');
      const groups = [];
      for (const s of doc.sections) {
        if (['summary', 'skills', 'education'].includes(s.key)) continue;
        let g = null, n = 0;
        for (const b of s.blocks) { if (!g || b.k === 'job') { g = { s, i: s.key === 'experience' ? n++ : 3, list: [] }; groups.push(g); } if (b.k === 'li' || (b.k === 'p' && s.key !== 'certs')) g.list.push(b); }
      }
      const floors = [(g) => [5, 4, 3][g.i] || 2, (g) => [4, 3, 2][g.i] || 1, (g) => [3, 2, 1][g.i] || 0, (g) => [2, 1][g.i] || 0, (g) => (g.i ? 0 : 1)];
      const done = () => fits(doc, usual, limit, width);
      for (const floor of floors) {
        for (;;) {
          if (done()) break;
          const c = groups.flatMap((g) => { const l = g.list.filter((b) => !b.cut && !b.keep); return g.list.filter((b) => !b.cut).length > floor(g) ? l.map((b) => ({ g, b, w: worth(b.t, hard) + Math.max(0, 4 - g.i * 1.3) })) : []; }).sort((a, b) => a.w - b.w)[0];
          if (!c) break;
          c.b.cut = true; cuts.push(c.b);
        }
        if (done()) break;
      }
      if (!done()) for (const s of doc.sections.filter((x) => x.key === 'other').reverse()) { if (done()) break; s.blocks.forEach((b) => { if (!b.cut && !b.keep) { b.cut = true; cuts.push(b); } }); }
      step = best(usual);
    }
    if (step < 0) step = best(STEPS.length - 1);
    const over = step < 0; if (over) step = STEPS.length - 1;
    const l = layout(flat(doc), STEPS[step], width);
    return { step, pages: l.pages, fill: l.fill, over, cuts };
  }

  const letterItems = (t) => t.replace(/\r/g, '').split(/\n{2,}/).flatMap((p) => p.split('\n').map((l, i) => ({ k: i ? 'contact' : 'para', t: l }))).filter((b) => b.t.trim());
  function fitLetter(text, width) {
    const items = letterItems(text), o = [11, 10.5, 10].map((fs, i) => ({ fs, margin: [72, 66, 58][i], lh: [1.35, 1.3, 1.22][i], gap: [1.2, 1.1, 0.9][i] }));
    const pick = o.find((x) => layout(items, x, width).pages === 1) || o[0];
    return { items, o: pick, ...layout(items, pick, width) };
  }

  return { LEX, readJob, findTerms, readResume, toText, flat, jobs, yearsOf, analyze, optimize, setSkill, polish, unsupported, letter, layout, fit, STEPS, PAGE, safe, lostText, fitLetter, partText, joinAnd, worth, prose, live, PASTTENSE, PRESENT, DEGREES, RANGE, when };
});
