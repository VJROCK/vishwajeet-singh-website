// Resume editor, keyword check, to-do list and practice progress.
// Everything is stored in this browser (localStorage) and never sent anywhere.
(function () {
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const flash = (b, t) => { const old = b.dataset.label || (b.dataset.label = b.textContent); b.textContent = t; setTimeout(() => { b.textContent = old; }, 1600); };

  // ---- Practice lists ----
  const boxes = $$('[data-ready]');
  if (boxes.length) {
    const ready = new Set(load('ready-v1', []));
    const bar = $('.practice'), out = $('.progress', bar);
    bar.hidden = false;
    const show = () => {
      const n = boxes.filter((b) => b.checked).length;
      out.textContent = n + ' of ' + boxes.length + ' ready';
    };
    boxes.forEach((b) => {
      b.checked = ready.has(b.dataset.ready);
      b.addEventListener('change', () => { ready[b.checked ? 'add' : 'delete'](b.dataset.ready); save('ready-v1', [...ready]); show(); });
    });
    $('[data-random]', bar).addEventListener('click', () => {
      const left = boxes.filter((b) => !b.checked), pool = left.length ? left : boxes;
      const q = pool[Math.floor(Math.random() * pool.length)].closest('.q');
      $$('.q.pick').forEach((x) => x.classList.remove('pick'));
      q.classList.add('pick');
      $('details', q).open = false;
      q.scrollIntoView({ block: 'center', behavior: 'instant' });
      $('summary', q).focus({ preventScroll: true });
    });
    const tog = $('[data-toggle]', bar);
    tog.addEventListener('click', () => {
      const open = !tog.textContent.startsWith('Hide');
      $$('.q details').forEach((d) => { d.open = open; });
      tog.textContent = open ? 'Hide all answers' : 'Show all answers';
    });
    show();
  }

  // ---- To-do list ----
  const list = $('#todo-list');
  if (list) {
    const groups = ['Today', 'This week', 'Later'];
    const start = [
      ['Today', 'Check the resume page against the next job you want'], ['Today', 'Say the 30-second introduction out loud three times'],
      ['This week', 'Write three project stories with real numbers'], ['This week', 'Solve five DSA problems with a timer'], ['This week', 'Practice one system design problem out loud'],
      ['Later', 'Post the first LinkedIn draft'], ['Later', 'Book a mock interview'],
    ].map(([g, t], i) => ({ id: i + 1, g, t, done: false }));
    let items = load('todos-v1', start);
    if (!Array.isArray(items)) items = start;
    const draw = () => {
      list.replaceChildren();
      groups.forEach((g) => {
        const mine = items.filter((i) => i.g === g);
        list.append(make('h3', '', g));
        if (!mine.length) list.append(make('p', 'count', 'Nothing here.'));
        mine.forEach((i) => {
          const row = make('div', 'todo' + (i.done ? ' done' : '')), lab = make('label'), box = make('input');
          box.type = 'checkbox'; box.checked = i.done;
          box.addEventListener('change', () => { i.done = box.checked; keep(); });
          lab.append(box, make('span', '', i.t));
          const sel = make('select'); sel.setAttribute('aria-label', 'Move: ' + i.t);
          groups.forEach((o) => { const op = make('option', '', o); op.selected = o === g; sel.append(op); });
          sel.addEventListener('change', () => { i.g = sel.value; keep(); });
          const del = make('button', 'small', 'Delete'); del.type = 'button'; del.setAttribute('aria-label', 'Delete: ' + i.t);
          del.addEventListener('click', () => { items = items.filter((x) => x !== i); keep(); });
          row.append(lab, sel, del); list.append(row);
        });
      });
      const left = items.filter((i) => !i.done).length;
      $('#todo-count').textContent = left + ' to do, ' + (items.length - left) + ' done';
    };
    const keep = () => { const ok = save('todos-v1', items); draw(); if (!ok) $('#todo-count').textContent += ' (not saved: browser storage is off)'; };
    $('#todo-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const box = $('#todo-new'), t = box.value.trim();
      if (!t) return;
      items.push({ id: Date.now(), g: $('#todo-group').value, t, done: false });
      box.value = ''; keep(); box.focus();
    });
    $('#todo-clear').addEventListener('click', () => { items = items.filter((i) => !i.done); keep(); });
    draw();
  }

  // ---- Resume ----
  const sheet = $('#resume');
  if (!sheet) return;
  const START = {
    name: "Vishwajeet Singh",
    title: "Senior .NET Full Stack Developer & Business Analytics | C# • .NET Core • SQL Server • Azure • Power BI",
    contact: "Phoenix, AZ (Local – available for on-site/hybrid, immediate start) • [phone] • [email] • linkedin.com/in/vishwajeet-singh-9560780614",
    summary: "Senior .NET developer and technical lead with 14+ years building and supporting business-critical web applications, APIs and SQL Server databases for healthcare, finance, media and enterprise clients. I design and code in C#, .NET Core and ASP.NET Web API, build REST microservices behind API gateways, and tune SQL Server for performance and high availability. I have led teams of 8–12 developers, set coding and CI/CD standards in Azure DevOps, and kept production systems at 99.9%+ uptime. Phoenix-based and ready to start immediately. My M.S. in Business Analytics adds a second strength: I turn application data into Power BI and Tableau dashboards, KPIs and predictive models that business users act on. Microsoft Certified Azure Solutions Architect Expert (AZ-305) and DevOps Engineer Expert (AZ-400).",
    highlights: "• .NET API performance: designed .NET microservices and REST Web APIs behind an API gateway, reducing integration latency by 40%.\n• Zero-data-loss migrations: moved SQL Server databases and .NET applications to the cloud for healthcare and finance clients, including Humana (Fortune 50).\n• Team leadership: led teams of 8–12 developers, setting coding, API, database and CI/CD standards and mentoring engineers into senior roles.\n• Faster releases: cut environment provisioning from days to under two hours with Azure DevOps pipelines and infrastructure as code.\n• Reliability: kept production applications and databases at 99.9%+ uptime across clients in four countries.\n• Business analytics: built a loan-default model on 167,608 loans (Random Forest, 90.0% accuracy, AUC 0.746) and KPI dashboards in Tableau and Power BI.",
    skills: ".NET & C#: C#, .NET Core / .NET, .NET Framework, ASP.NET Web API, REST APIs, microservices, Entity Framework, dependency injection, Visual Studio\nFront End: JavaScript, React, HTML, CSS\nDatabase: SQL Server, T-SQL, stored procedures, indexing, partitioning, query tuning, Azure SQL / Managed Instance, Cosmos DB, MongoDB, DynamoDB, Oracle\nCloud & DevOps: Azure (App Services, API Management, Azure SQL, Monitor), AWS, GCP; Azure DevOps, Git, GitLab CI/CD, Docker, Kubernetes, Terraform, ARM, Bicep\nIntegration & Security: API gateways, event and batch integration, Azure AD / Entra ID, OAuth/MFA, RBAC, encryption, HIPAA\nBusiness Analytics: Power BI, Tableau, KPI dashboards, data modeling, ETL/ELT (Azure Data Factory, Dataflow), Synapse, Databricks, BigQuery, Python, predictive modeling (Random Forest, regression), statistical analysis\nAI & Practices: Generative AI / LLM integration (Anthropic Claude), Agile/Scrum, code reviews, unit and integration testing, production support",
    roles: [
      {"role": "Director of Analytics", "org": "ClearWays AI | Arizona", "dates": "Aug 2026 – Sep 2026", "points": "• Led design, build and rollout of a web-based content QA platform for Lane Terralever (Phoenix) that validates published pages against source copy, Figma designs and image libraries before release.\n• Delivered production features: secure TOTP sign-in, password recovery, multi-client project switching, multilingual checks and a human approval step; piloted on a 501-page website migration.\n• Owned requirements, feasibility and a five-phase roadmap taking the tool from pilot to a reusable multi-client product.\n• Documented the solution in a full requirements workbook, governance plan and standard operating procedure for the client team.\n• Set engineering, testing and release standards and ran test cycles with the client's QA lead before each release.\n• Supported the platform in daily production use, triaging issues and shipping fixes with the client's development team.\n• Led the analytics function, standardizing data models and automated workflows across client deliverables and reporting progress to client leadership."},
      {"role": "Enterprise Solutions Specialist", "org": "Independent Consulting Practice — Software, Cloud & Data | Phoenix, AZ", "dates": "Nov 2023 – Jul 2026", "points": "• Designed and built .NET microservices and REST Web APIs behind Azure API Management, reducing integration latency by 40%.\n• Built CI/CD pipelines in Azure DevOps with ARM and Terraform, cutting environment provisioning from days to under two hours.\n• Ran production SQL databases (Azure SQL Managed Instance, Cosmos DB) at 99.9%+ uptime with monitoring, alerting, backup and disaster recovery.\n• Built secure API integrations using Azure AD / Entra ID, OAuth and role-based access, and applied encryption and audit logging for regulated clients.\n• Scoped client requirements, wrote design documents and estimates, and coordinated testing and production readiness with client IT teams.\n• Built cloud data platforms (Azure Data Factory, Synapse, ADLS Gen2, Databricks) that moved clients from batch reporting to near-real-time analytics.\n• Delivered Power BI reporting and KPI dashboards on top of application data so business users could track operations without developer help.\n• Added AI-assisted automation with human review steps to client workflows, using LLM services alongside existing .NET and SQL systems.\n• Coordinated with client IT, security and vendor teams on integration, testing, cutover and post-release support."},
      {"role": "Senior Cloud & Data Architect (Consultant)", "org": "ATOS — clients: Humana (Fortune 50), WSP Global | Bengaluru, India — U.S. clients", "dates": "Dec 2021 – Oct 2023", "points": "• Led HIPAA-compliant application and data platforms for Humana, covering secure access, encryption, high availability and disaster recovery.\n• Delivered a SQL Server migration with zero data loss, including test planning, data validation, reconciliation and cutover.\n• Designed identity integration (Azure AD, B2C, MFA) and hybrid network connectivity for large user populations.\n• Moved .NET and SQL Server workloads to Azure with high availability, failover and disaster recovery designed in.\n• Built analytics pipelines in BigQuery and Dataflow supporting fraud-detection use cases.\n• Led architecture and code reviews with client engineering teams, and reduced cloud cost through usage analysis and right-sizing."},
      {"role": "Azure SQL Database Administrator & Cloud Architect", "org": "Powermatrix / Powerserv Technologies | Noida, India", "dates": "Nov 2019 – Nov 2021", "points": "• Led a team of 8–12 developers building cloud applications for healthcare and finance clients; assigned work, reviewed code and tracked delivery.\n• Designed .NET microservices and secure REST API integrations, and set API, database and CI/CD standards for the team.\n• Migrated on-premises SQL Server and .NET applications to Azure; tuned SQL Server through indexing, partitioning and query optimization.\n• Built high-availability designs with failover groups and automated backups, and owned production support and incident root-cause analysis.\n• Wrote and optimized T-SQL stored procedures and queries behind application APIs, cutting slow-running reports and transactions.\n• Built ETL pipelines and oversaw data governance for reporting and analytics teams.\n• Automated build and release with Azure DevOps pipelines so developers could deploy to test and production consistently."},
      {"role": "Senior Software Developer / Team Lead", "org": "VRS Technologies | Noida, India", "dates": "Aug 2019 – Oct 2019", "points": "• Designed the data and application architecture for a marketing content personalization platform (short-term engagement).\n• Defined the data model and integration approach and guided the development team through the initial build."},
      {"role": "Project Lead (Software Engineer → Senior Engineer → Team Lead → Project Lead)", "org": "4C Plus Internet Company Ltd. | India, South Africa, Namibia, Malawi", "dates": "Dec 2010 – Jul 2019", "points": "Project Lead / Team Lead\n• Led development teams delivering an ERP platform (finance, payments, CRM, ad-booking) for 20+ media and publishing clients, including Times of India, Hindustan Times and Indian Express.\n• Delivered installs, upgrades and go-lives at client sites in South Africa, Namibia and Malawi with zero production data loss and 99.9% uptime.\n• Analyzed client requirements, assessed feasibility and effort, and planned releases against agreed timelines.\n• Reviewed testing before release, supported deployments and provided production support to client operations teams.\n• Set coding and documentation standards, ran code reviews and mentored developers into senior roles.\nSoftware Engineer / Senior Software Engineer\n• Designed, coded and maintained modules across finance, payments, CRM and booking workflows, backed by relational databases.\n• Wrote technical and user documentation, and resolved production issues raised by client teams after go-live."},
    ],
    projects: "• MyBooking: full-stack self-service booking application — React front end, Node.js services, Amazon DynamoDB.\n• AI-Assisted Content QA Platform: multi-client web app with secure sign-in and human approval workflow, in daily production use.\n• Loan Default Prediction (M.S. Business Analytics): compared machine learning models on 167,608 consumer loans; selected Random Forest at 90.0% test accuracy and AUC 0.746, with results in a Tableau dashboard.\n• Emergency Department Visit Time Analysis (MIS-690 Capstone): analyzed about 10,000 public CMS hospital records to study what drives ED visit duration, with findings for hospital operations leaders.",
    education: "M.S. Business Analytics (STEM) — Grand Canyon University, Phoenix, AZ, 2026\nB.Tech. Information Technology — Uttar Pradesh Technical University, India, 2010",
    certs: "Microsoft Certified: Azure Solutions Architect Expert (AZ-305)\nMicrosoft Certified: DevOps Engineer Expert (AZ-400)\nMongoDB Certified Developer, Associate\nAnthropic: Model Context Protocol, Claude Code in Action (2026)",
    keywords: 'Microsoft Azure, Azure Data Factory, Azure Synapse Analytics, Databricks, ADLS Gen2, Power BI, Azure SQL, Cosmos DB, Azure DevOps, Terraform, ARM Templates, Bicep, CI/CD, API Management, REST APIs, Microservices, Azure Monitor, KQL, Azure Virtual Desktop, Azure AD, Entra ID, RBAC, MFA, Cloud Migration, Enterprise Architecture, Solution Architecture, Data Engineering, GenAI, RAG, LLMs, Agentic AI, GCP, BigQuery, Dataflow, Cloud Security, HA/DR',
  };
  const copyOf = (o) => JSON.parse(JSON.stringify(o));
  let r = load('resume-v2', null);
  if (!r || !Array.isArray(r.roles)) r = copyOf(START);
  const field = (obj, key, label, cls) => {
    const e = make('div', 'f ' + (cls || ''), obj[key]);
    try { e.contentEditable = 'plaintext-only'; } catch (x) { e.contentEditable = 'true'; }
    e.setAttribute('role', 'textbox'); e.setAttribute('aria-multiline', 'true'); e.setAttribute('aria-label', label); e.spellcheck = true;
    e.addEventListener('input', () => { obj[key] = e.innerText.replace(/\n$/, ''); save('resume-v2', r); });
    return e;
  };
  const draw = () => {
    sheet.replaceChildren(field(r, 'name', 'Name', 'r-name'), field(r, 'title', 'Title', 'r-title'), field(r, 'contact', 'Contact details', 'r-contact'));
    const head = (t) => sheet.append(make('h3', '', t));
    const part = (title, key) => { head(title); sheet.append(field(r, key, title)); };
    part('Profile', 'summary'); part('Career highlights', 'highlights'); part('Technical skills', 'skills');
    head('Professional experience');
    r.roles.forEach((o, i) => {
      const box = make('div', 'r-role'), top = make('div', 'r-top');
      const del = make('button', 'small', 'Remove'); del.type = 'button'; del.setAttribute('aria-label', 'Remove role ' + (i + 1));
      del.addEventListener('click', () => { if (confirm('Remove this role from the resume?')) { r.roles.splice(i, 1); save('resume-v2', r); draw(); } });
      top.append(field(o, 'role', 'Job title', 'r-job'), field(o, 'dates', 'Dates', 'r-dates'), del);
      box.append(top, field(o, 'org', 'Company and place', 'r-org'), field(o, 'points', 'What you did')); sheet.append(box);
    });
    part('Selected projects', 'projects'); part('Education', 'education'); part('Certifications', 'certs'); part('Technical keywords', 'keywords');
  };
  const plain = () => [r.name, r.title, r.contact, '', 'PROFILE', r.summary, '', 'CAREER HIGHLIGHTS', r.highlights, '', 'TECHNICAL SKILLS', r.skills, '', 'PROFESSIONAL EXPERIENCE',
    ...r.roles.flatMap((o) => [o.role + ' | ' + o.dates, o.org, o.points, '']), 'SELECTED PROJECTS', r.projects, '', 'EDUCATION', r.education, '', 'CERTIFICATIONS', r.certs, '', 'TECHNICAL KEYWORDS', r.keywords].join('\n');
  draw();
  $('#r-print').addEventListener('click', () => {
    if (/\[[^\]]+\]/.test(plain()) && !confirm('Some [bracketed] notes are still in the resume and will be printed. Continue?')) return;
    print();
  });
  $('#r-copy').addEventListener('click', async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(plain()); flash(b, 'Copied'); } catch (x) { flash(b, 'Copy failed'); } });
  $('#r-add').addEventListener('click', () => { r.roles.unshift({ role: '[Job title]', org: '[Company | Place]', dates: '[Dates]', points: '• [What changed because of you, with a number]' }); save('resume-v2', r); draw(); $('.r-job', sheet).focus(); });
  $('#r-reset').addEventListener('click', () => { if (confirm('Replace your edits with the original resume? This cannot be undone.')) { r = copyOf(START); save('resume-v2', r); draw(); } });

  // ---- Keyword check ----
  const WORDS = [['React'], ['Next.js', 'next\\.?js'], ['TypeScript'], ['JavaScript'], ['Tailwind CSS', 'tailwind'], ['HTML'], ['CSS'], ['Java'], ['Spring Boot', 'spring ?boot'], ['Python'], ['C#', 'c#'], ['.NET', '\\.net'], ['Node.js', 'node\\.?js'], ['NestJS', 'nest\\.?js'], ['REST APIs', 'rest(?:ful)? apis?'], ['GraphQL'], ['Microservices', 'microservices?'], ['Distributed systems', 'distributed (?:systems?|architecture)'], ['Event-driven architecture', 'event[- ]driven'], ['Kafka'], ['RabbitMQ'], ['Azure Service Bus', 'service bus'], ['Azure Event Grid', 'event grid'], ['BullMQ'], ['PostgreSQL', 'postgres(?:ql)?'], ['SQL Server'], ['Oracle'], ['NoSQL'], ['MongoDB'], ['SQL'], ['Azure'], ['AWS'], ['GCP', 'gcp|google cloud'], ['Docker'], ['Kubernetes', 'kubernetes|k8s|aks|eks|gke'], ['Terraform'], ['Infrastructure as code', 'infrastructure[- ]as[- ]code|iac|infrastructure automation'], ['CI/CD', 'ci/cd'], ['Jenkins'], ['GitHub Actions'], ['DevOps'], ['Linux', 'linux|unix'], ['Bash and shell', 'bash|shell script(?:s|ing)?'], ['Datadog'], ['Splunk'], ['Grafana'], ['New Relic'], ['Dynatrace'], ['APM'], ['Distributed tracing', '(?:distributed )?tracing'], ['Observability'], ['SLOs', 'slos?|slis?'], ['Incident response', 'incident (?:response|management)'], ['Root-cause analysis', 'root[- ]cause'], ['LLM', 'llms?|large language models?'], ['RAG', 'rag|retrieval[- ]augmented'], ['AI agents', '(?:ai|intelligent) agents?'], ['Generative AI', 'generative ai|gen ?ai'], ['Machine learning'], ['Data pipelines', 'pipelines? ?(?:for data)?|etl|elt'], ['Power BI'], ['LangChain'], ['LangGraph'], ['LlamaIndex', 'llama ?index'], ['MCP', 'mcp|model context protocol'], ['Embeddings', 'embeddings?'], ['Vector databases', 'vector (?:databases?|stores?|search)|pinecone|faiss|pgvector|weaviate'], ['Amazon Bedrock', 'bedrock'], ['OpenAI'], ['Anthropic'], ['FastAPI'], ['Flask'], ['OAuth', 'oauth(?: ?2(?:\\.0)?)?'], ['OpenID Connect', 'openid connect|oidc'], ['JWT'], ['Helm'], ['DevSecOps'], ['Cryptography', 'cryptograph(?:y|ic)'], ['PKI'], ['AWS Lambda', 'lambda'], ['DynamoDB'], ['API Gateway'], ['CloudFormation'], ['AWS CDK', 'cdk'], ['Responsible AI'], ['Serverless'], ['Azure Data Factory', 'data factory|adf'], ['Azure Synapse', 'synapse'], ['Data lake', 'data lake|adls'], ['Cosmos DB', 'cosmos ?db'], ['Azure DevOps'], ['ARM templates', 'arm templates?'], ['Bicep'], ['API Management', 'api management|apim'], ['Azure Monitor'], ['KQL', 'kql|kusto'], ['Azure Virtual Desktop', 'virtual desktop|avd|wvd'], ['Entra ID', 'entra(?: id)?|azure ad|azure active directory'], ['RBAC', 'rbac|role[- ]based access'], ['MFA', 'mfa|multi-?factor'], ['Cloud migration', 'cloud migrations?'], ['Enterprise architecture', 'enterprise architect(?:ure)?'], ['Solution architecture', 'solutions? architect(?:ure)?'], ['Data engineering'], ['Agentic AI', 'agentic'], ['BigQuery'], ['Dataflow'], ['Disaster recovery', 'disaster recovery|ha/dr'], ['Prompt engineering'], ['HIPAA'], ['FHIR'], ['Tableau'], ['Databricks'], ['Snowflake'], ['ERP'], ['POS', 'pos|point of sale'], ['Inventory'], ['Order management'], ['Omnichannel'], ['Supply chain'], ['Governance'], ['Security'], ['Presales', 'pre-?sales'], ['Stakeholder management', 'stakeholders?'], ['Mentoring', 'mentor(?:ing|s)?']];
  const has = (text, [label, re]) => new RegExp('(?<![\\w#.])(?:' + (re || label) + ')(?![\\w#])', 'i').test(text);
  $('#jd-check').addEventListener('click', () => {
    const jd = $('#jd').value, out = $('#jd-out'), mine = plain();
    out.replaceChildren();
    if (!jd.trim()) { out.append(make('p', '', 'Paste a job description first.')); return; }
    const want = WORDS.filter((w) => has(jd, w)), yes = want.filter((w) => has(mine, w)), no = want.filter((w) => !has(mine, w));
    if (!want.length) { out.append(make('p', '', 'None of the known keywords were found. Check that you pasted the full text.')); return; }
    const group = (t, ws, cls) => { if (!ws.length) return; out.append(make('h3', '', t)); const d = make('div', 'tags'); ws.forEach((w) => d.append(make('span', 'small ' + cls, w[0]))); out.append(d); };
    out.append(make('p', '', 'Your resume mentions ' + yes.length + ' of ' + want.length + ' keywords in this posting.'));
    group('Already in your resume', yes, 'yes');
    group('Missing: add only the ones you have really used', no, 'no');
  });
})();
