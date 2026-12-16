// The rules behind the two interview prep pages: turn a job description, or a resume, into questions with answers.
// No page code in here, so it can also be run with Node. assets/prep.js is the page, assets/prep-bank.js has the skill questions.
// Anything about the person comes from their resume. What only they can know is left as [a blank to fill].
(function (root, make) {
  if (typeof module !== 'undefined' && module.exports) module.exports = make(require('./ats-engine.js'), require('./prep-bank.js')); else root.PREP = make(root.ATS, root.PREP_BANK);
})(this, function (A, BANK) {
  'use strict';
  const { joinAnd, polish, prose, worth, live, PASTTENSE, PRESENT, DEGREES } = A;
  const words = (s) => s.split(/\s+/).filter(Boolean).length;
  const low = (s) => s.charAt(0).toLowerCase() + s.slice(1), up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const an = (s) => (/^(?:[aeio]|u(?!ni|se|ti)|[FHLMNRSX][A-Z]\b)/i.test(s) && !/^(?:one|eu)/i.test(s) ? 'an ' : 'a ') + s;
  const end = (s) => s.trim().replace(/[\s.;,:]+$/, '');
  const short = (s, n = 24) => { const t = end(s), w = t.split(/\s+/); if (w.length <= n) return t; const c = w.slice(0, n).join(' '), cut = Math.max(c.lastIndexOf(','), c.lastIndexOf(';')); return end(cut > c.length * 0.5 ? c.slice(0, cut) : c) + '…'; };
  const say = (...parts) => parts.filter(Boolean).join(' ');

  // Skills close enough to share a question when the bank has none of their own.
  const NEAR = { 'Azure Synapse': 'Data warehousing', 'Amazon Redshift': 'Data warehousing', BigQuery: 'Data warehousing', 'Microsoft Fabric': 'Data lake', ADLS: 'Data lake', 'T-SQL': 'SQL', 'PL/SQL': 'Oracle', Bicep: 'Infrastructure as code', CloudFormation: 'Infrastructure as code', Helm: 'Kubernetes', GitLab: 'CI/CD', GitHub: 'Git', 'Spring Boot': 'Java', 'ASP.NET': '.NET', Pandas: 'Python', NumPy: 'Python', Django: 'Python', FastAPI: 'REST APIs', Flask: 'REST APIs', 'API design': 'REST APIs', RBAC: 'Identity and access management', MFA: 'Identity and access management', 'OpenID Connect': 'OAuth', SAML: 'Single sign-on', Datadog: 'Monitoring', Grafana: 'Monitoring', Prometheus: 'Monitoring', 'New Relic': 'Monitoring', Dynatrace: 'Observability', 'Azure Monitor': 'Monitoring', 'Risk assessment': 'Risk management', 'Azure Functions': 'Serverless', 'Next.js': 'React', NestJS: 'Node.js', LangChain: 'AI agents', LangGraph: 'AI agents', Embeddings: 'Vector databases', 'AI governance': 'Responsible AI', 'scikit-learn': 'Machine learning', PyTorch: 'Deep learning', TensorFlow: 'Deep learning', Playwright: 'Test automation', Cypress: 'Test automation', DevSecOps: 'DevOps', PMO: 'Program management', 'Content marketing': 'Digital marketing', 'Email marketing': 'Digital marketing', HubSpot: 'CRM', Logistics: 'Supply chain', 'Sales strategy': 'Account management', 'Customer success': 'Account management', Bookkeeping: 'Accounting', GAAP: 'Accounting', 'Accounts receivable': 'Accounts reconciliation', 'Performance management': 'Training and development', 'Curriculum development': 'Lesson planning', 'User research': 'UX design', Wireframing: 'UX design', Prototyping: 'UX design', 'UI design': 'UX design', Firewalls: 'Networking', 'Load balancing': 'High availability', Virtualization: 'VMware' };
  const FALLBACK = [
    ['How would you use $X in this job, and how would you get up to speed?', 'I would start with how your team uses $X today: which tasks depend on it, who knows it best, and what usually goes wrong. Then I would take one small, real task and finish it with a review from that person. I read the official documentation for the parts I need and keep short notes as I go. That way I do useful work early, and I learn your way of using it, not only the general way.'],
    ['What good habits would you follow when working with $X?', 'I keep it simple and repeatable. I follow the team standard for $X, write down settings and decisions, and test a change on something small before it reaches anyone else. I ask for a review when the risk is high. If I see the same problem twice, I fix the cause and share what I learned, so the whole team gets better at it.'],
    ['How would you explain the value of $X to someone who does not know it?', 'I would start with their problem and not with the tool. I would show one example from their own work, before and after $X, and say what it saves: time, errors or cost. I would also be honest about what it does not do. If they can repeat the main point in their own words, I have explained it well.'],
    ['What would you do if something went wrong with $X?', 'First I would limit the effect on users and tell the people who need to know. Then I would check what changed, read the exact error, and test one idea at a time until I find the cause. If I am stuck after a reasonable time, I ask for help early. After the fix I write down what happened and add a check, so that it does not come back.'],
  ];

  // ---- The person, from their resume ----
  function person(resume, file, now) {
    const doc = A.readResume(resume, !!file && file.unwrapped), jobs = A.jobs(doc).filter((j) => j.title || j.org || j.bullets.length), text = A.toText(doc), years = A.yearsOf(doc, now);
    const points = [];
    const add = (b, j, i) => { const t = end(polish(b.t)), n = words(t); if (n >= 4 && n <= 60 && !points.some((p) => p.t === t)) points.push({ t, j, i, num: /\d/.test(t), used: 0 }); };
    jobs.forEach((j, i) => j.bullets.forEach((b) => add(b, j, i)));
    // No bullet marks in the file: the plain lines under a dated job are its bullets.
    if (!points.length) {
      let j = null, i = -1;
      for (const s of doc.sections.filter((x) => x.key === 'experience')) for (const b of live(s)) {
        if (b.r || !j) { if (b.r || b.k === 'job') { const own = jobs.find((x) => x.heads.includes(b)); if (own && own !== j) { j = own; i++; } } } else if (words(b.t) >= 3 && !/,\s*[A-Z]{2}$/.test(b.t) && (!j.org || !b.t.includes(j.org)) && b.t !== j.title) add(b, j, i);
      }
      if (points.length) jobs.splice(0, jobs.length, ...jobs.filter((x) => points.some((p) => p.j === x) || x.dates));
    }
    let title = '';
    for (const s of doc.sections.filter((x) => x.key === 'projects')) { title = ''; for (const b of live(s)) { if (b.k === 'job') title = end(b.t.split(/\s+[|–—]\s+/)[0]); else if (b.k === 'li' || b.k === 'p') add(b, { title: '', org: '', project: title, heads: [], bullets: [] }, 1); } }
    const skills = A.LEX.filter((e) => e.kind === 'hard' && e.find(text).length).map((e) => ({ ...e, proof: points.filter((p) => e.find(p.t).length) })).sort((a, b) => b.proof.length - a.proof.length);
    const me = jobs[0] || {}, y = Math.floor(years), seen = (key) => doc.sections.filter((s) => s.key === key).flatMap(live);
    return { doc, jobs, text, years, y, points, skills, me, edu: seen('education').filter((b) => DEGREES.some((d) => d[2].test(b.t))), certs: seen('certs').map((b) => end(b.t.split(/\s+[|–—]\s+/)[0])).filter((t) => t && t.length < 80), summary: seen('summary').map((b) => b.t).join(' ') };
  }
  const DOING = /^(?:care|help|assist|monitor|perform|train|provide|prepare|handle|serve|sell|plan|check|process|review|report|answer|assess|administer|clean|operate|organize|schedule|track|test|fix|resolve|teach|coach|supervise|collaborate|communicate|document|educate|ensure|conduct|make|keep|use|take|run|give|set)$/i;
  const where = (j) => (j.project ? 'In my project "' + j.project + '"' : j.org ? 'At ' + j.org : j.title ? 'In my job as ' + j.title : 'In my work');
  // A resume bullet as a spoken sentence. Only the opening words are added.
  function told(p, lead) {
    const at = lead === undefined ? where(p.j) : lead, w = p.t.split(/\s+/)[0], head = at ? at + ', ' : '';
    p.used++;
    const s = PASTTENSE.test(w) || ((PRESENT.test(w) || DOING.test(w)) && p.j.now) ? head + 'I ' + low(p.t) + '.' : /^[a-z]+ing$/i.test(w) ? (at ? at + ', my work included ' : 'My work included ') + low(p.t) + '.' : (at ? at + ', this was part of my work: ' : 'This was part of my work: ') + p.t + '.';
    return up(s);
  }
  // The best bullets for a need, taking the ones not used yet first so answers do not all repeat the same story.
  const pick = (P, test, n = 1, score = () => 0) => (P ? P.points.filter((p) => test(p.t, p)).map((p) => ({ p, w: score(p) + (p.num ? 1.5 : 0) - p.i * 0.6 - p.used * 2.5 })).sort((a, b) => b.w - a.w).slice(0, n).map((x) => x.p) : []);
  const tellAll = (ps) => ps.map((p, i) => (i && p.j === ps[i - 1].j ? told(p, 'In the same ' + (p.j.project ? 'project' : 'job')) : told(p))).join(' ');
  const role = (j) => (j.title ? an(j.title) : 'part of the team') + (j.org ? ' at ' + j.org : '');
  const who = (P) => { const { me, y } = P; return (me.title || me.org ? (me.now ? "I'm " + (me.title ? an(me.title) + (me.org ? ' at ' + me.org : '') : 'working at ' + me.org) : 'My most recent job was ' + (me.title ? 'as ' + role(me) : 'at ' + me.org)) : 'I work in [your field]') + (y >= 1 ? (me.now ? ', with ' : ', and I have ') + (y === 1 ? 'about a year' : 'about ' + y + ' years') + ' of experience' : '') + '.'; };
  const strong = (P, n, only) => prose((only || P.skills).filter((s) => !only || s.find(P.text).length).slice(0, n + 3)).slice(0, n);

  // ---- Questions about how the person works ----
  // skill, question, how I work, words in a resume bullet that show it
  const SOFT = [
    ['Problem solving', 'Tell me about a difficult problem you solved.', 'When I face a hard problem, I first make sure I understand it: what is happening, since when and who is affected. Then I split it into parts, test one idea at a time, and keep the people who are waiting informed. At the end I fix the cause and not only the symptom.', /\b(resolv|solv|troubleshoot|troubleshot|fix|root cause|debug|restor|eliminat|recover)\w*/i],
    ['Leadership', 'Tell me about a time you led people or took the lead.', 'I lead by making the goal clear, giving each person something they own, and removing what blocks them. I check progress often in small steps and not once at the end. When it goes well, the team gets the credit, and when it goes wrong, I take responsibility and fix it.', /\b(?:led|supervis\w*|mentor\w*|coach\w*|trained|team of|manag\w* (?:a |the |an )?(?:[\w-]+ )?(?:team|staff|people|engineers))\b/i],
    ['Collaboration', 'How do you work with other teams?', 'I start by learning what the other team needs and how they measure success. We agree on who does what and by when, and we write it down. I share problems early, because surprises damage trust more than bad news does.', /\b(collaborat|partner|cross-functional|worked with|coordinat|stakeholder|across|together)\w*/i],
    ['Time management', 'How do you handle several deadlines at the same time?', 'I list everything, then sort it by effect and by date. If two things are both urgent, I ask the owner which one matters more and do not guess. I break large work into steps, protect time for the important part, and say early if a date is at risk, together with a suggestion.', /\b(deadline|on time|on schedule|ahead of|prioriti|deliver|launch|simultaneous|multiple)\w*/i],
    ['Communication', 'How do you explain something complex to people without your background?', 'I start with what it means for them, in one or two sentences, and leave out the special terms. I use an example from their own work. Then I ask them what they will do next, because the answer shows me if I was clear. Details go in writing for those who want them.', /\b(present(?!ly)|explain|communicat|train|brief|executive|demo|workshop|taught)\w*/i],
    ['Stakeholder management', 'How do you handle stakeholders who want different things?', 'I talk to each of them alone first, to learn the need behind the request. Then I bring them together around the shared goal and show the options with cost and effect. If they still disagree, I ask the person who owns the decision to decide, and I write down what was decided and why.', /\b(stakeholder|client|customer|executive|business|requirement|vendor)\w*/i],
    ['Mentoring', 'How do you help other people get better at their work?', 'I ask what they want to learn and give them a real task that is a little above their level. I show the first step, let them try, and review it with them soon after. I explain the reason and not only the correction. After some time they teach it to someone else, and that is when I know it worked.', /\b(mentor|coach|train|taught|teach|onboard|guid|hire|interview)\w*/i],
    ['Adaptability', 'Tell me about a time when things changed and you had to adapt.', 'When something changes, I ask what the new goal is and what stays the same. I stop the work that no longer helps, make a short new plan, and tell everyone affected. I try not to lose time being annoyed about it. Often part of the earlier work can still be used.', /\b(migrat|transition|adapt|convert|moderni|transform|replac|adopt|switch)\w*/i],
    ['Attention to detail', 'How do you make sure your work is correct?', 'I agree on what correct means before I start. I use a checklist for repeated work, test the unusual cases, and compare the result with a second source. For anything important I ask another person to look at it. If I still make a mistake, I fix it, say so, and add a check.', /\b(quality|accura|audit|complian|test|review|validat|valid|error|standard|secur)\w*/i],
    ['Decision making', 'How do you make a decision when you do not have all the information?', 'I ask what happens if I am wrong and if it can be undone. If it can, I decide quickly and learn from the result. If it cannot, I get the one or two facts that would change my mind and ask someone with experience. I write down the reason, so we can look at it again later.', /\b(select|evaluat|chose|decid|assess|recommend|architect|defin)\w*/i],
    ['Critical thinking', 'Tell me about something you improved.', 'I look for work that is slow, repeated or often wrong, and I measure it before I touch it. I try the smallest change that could help, compare before and after, and keep it only if it really is better. Then I write it down, so that the improvement stays.', /\b(improv|reduc|increas|automat|optimi|streamlin|saving|saved|cut|faster|decreas)\w*/i],
    ['Customer focus', 'How do you make sure you are solving the right problem for the customer?', 'I talk to the people who use it and ask what they are trying to get done, not only what they asked for. I show something early, even if it is rough, and watch how they use it. After delivery I check if their problem is really gone.', /\b(customer|client|user|patient|student|guest|member|satisf)\w*/i],
    ['Teamwork', 'What role do you usually take in a team?', 'I like to be the person who makes things clear. I ask the simple question, write down what we agreed, and make sure nothing falls between two people. I help others when my part is done, and I ask for help when I need it. I also listen, because the quiet person often has the best point.', /\b(team|collaborat|support|assist|partner)\w*/i],
    ['Presentation skills', 'How do you prepare for an important presentation?', 'I ask who will be there and what they need to decide. I put the main message first, support it with two or three facts, and keep the rest as backup. I practice out loud with a clock and prepare for the hardest questions. At the end I say clearly what I need from them.', /\b(present|demo|workshop|executive|speak|pitch)\w*/i],
    ['Negotiation', 'Tell me how you negotiate.', 'I prepare by knowing what I need, what I can give, and what I will do if we do not agree. I ask many questions first, because the other side often cares about something different from the price. I look for a result both sides can live with, and confirm it in writing.', /\b(negotiat|contract|vendor|procure|agreement|sold|sales)\w*/i],
  ];
  const softItem = (s, P) => {
    const ev = pick(P, (t) => s[3].test(t), 1)[0];
    return { q: s[1], a: say(ev && 'A good example is this one. ' + told(ev), s[2]), tip: ev ? 'Add how it ended and what you learned.' : 'Add one short example of your own.' };
  };
  // Questions where the true answer is not in any resume. The blanks are for the person.
  const HARDER = [
    { q: 'Tell me about a conflict with a colleague and how you handled it.', a: 'I try to solve it early and in private. I ask for their view first, because I often miss part of the picture. Then we look at the shared goal and the facts, and agree on one next step. One example: [who disagreed, about what, in one sentence]. We talked directly, agreed on [what you agreed], and kept working well together.' },
    { q: 'Tell me about a mistake you made and what you learned.', a: 'One mistake I remember is [a real mistake, in one sentence]. I told the people affected right away, fixed it, and looked for why it could happen. Since then I [what you do differently now]. I prefer to speak up early, because a small mistake that is hidden becomes a big one.' },
    { q: 'What is your biggest weakness?', a: 'I am working on [a real weakness that is not a main part of this job]. It matters to me, so I do something about it: [one step you already take, such as a course, a checklist or asking for feedback]. It is better than it was a year ago, and I still keep an eye on it.' },
    { q: 'What salary are you looking for?', a: 'Based on the role and the market, I am looking for something between [low number] and [high number]. I would like to understand the full package and the responsibilities before I fix a number. If the job is right for both of us, I am sure we can agree. May I ask what range you have planned?' },
    { q: 'When can you start?', a: 'I can start [date, or "after my notice period of … weeks"]. I want to finish my current work properly and hand it over well, as I would do here too. If you need something earlier, such as paperwork or a first meeting with the team, I am happy to arrange that.' },
  ];
  const EASY = [
    { q: 'Where do you see yourself in five years?', a: 'I want to be very good at this kind of work and be someone others come to for help. In the first years that means learning your business and delivering well. Later I would like more responsibility, either as an expert or by leading people, depending on what the team needs. Growing in one place matters more to me than changing titles quickly.' },
    { q: 'How do you handle pressure?', a: 'Pressure is easier when I know what comes first. I take a moment to list what must happen today and what can wait, and I check that with my manager. Then I work through it step by step and give short updates. I also look at why it happened, because the same emergency every month is a planning problem.' },
    { q: 'How do you learn something new quickly?', a: 'I pick a small real task and learn what I need for it, rather than reading everything first. I use the official documentation, ask someone experienced what beginners get wrong, and keep notes in my own words. After that I explain it to someone else. If I can do that clearly, I know it.' },
    { q: 'How do you react to critical feedback?', a: 'I listen until the end and ask for an example, so that I understand it correctly. I thank the person, because it is easier to say nothing. Then I choose one thing to change and go back after a few weeks to ask if it is better. I do not agree with every comment, but I always think about it.' },
    { q: 'What kind of manager do you work best with?', a: 'I work best with someone who is clear about the goal and lets me find the way. I like a short regular talk, honest feedback, and the freedom to ask questions. In return I share progress and problems early, so my manager never has to chase me.' },
    { q: 'How do you work when you are remote or in different places?', a: 'I make my work visible. I write down decisions, keep tasks up to date, and answer within an agreed time. I use calls for things that need discussion and messages for the rest. I also take time for a normal conversation with people, because trust makes remote work much easier.' },
    { q: 'What do you do when you disagree with your manager?', a: 'I say so in private, with facts and another option, and I ask what I may not know. If the decision stays the same, I support it fully, unless it is unsafe or not honest. Going along in the meeting and complaining later helps nobody.' },
    { q: 'What motivates you at work?', a: 'I like to see that something I did makes another person\'s work easier. I also enjoy learning and solving a problem that looked impossible on Monday. Good colleagues and a clear purpose matter to me more than an easy day.' },
    { q: 'How do you say no to a request?', a: 'I do not only say no. I explain what I am working on and what would have to wait, and I ask which one is more important. Often we find a smaller version or a later date. People accept a no much better when they understand the reason.' },
    { q: 'How do you keep your skills up to date?', a: 'I keep a small habit instead of a big plan. I follow a few good sources, try new things on a small example, and learn most from colleagues and from reviews of real work. Every few months I choose one subject to go deeper on, based on what my work needs next.' },
    { q: 'How do you hand over work to someone else?', a: 'I write down the current state, the open points, where things are and who to ask. Then I walk the person through it and let them do one task while I watch. I stay available for questions for some time. I know the handover worked when they no longer need me.' },
    { q: 'What do you do when you get a task you have never done before?', a: 'I ask what a good result looks like and by when it is needed. Then I look for something similar that was done before and talk to the person who did it. I make a first small version early and ask for feedback, so I find out on day two and not on day ten if I am going the wrong way.' },
  ];
  const ASK = (topic, company) => ({ q: 'Do you have any questions for us?', a: 'Yes, thank you. First, what would a good result look like after the first six months? Second, what is the biggest challenge the team has right now' + (topic ? ', for example around ' + topic : '') + '? And third, how does the team work together day to day? I would also like to know what the next steps are' + (company ? ' and what you personally like about working at ' + company : '') + '.' });

  // Practical questions for any job, for when the text names few skills or tasks.
  const PRACTICAL = [
    { q: 'How do you start a new piece of work?', a: 'I make sure I know what the result should be, who needs it and when. I look at what already exists, then split the work into small steps and start with the one that could cause the most trouble. I show a first version early. That way a wrong idea costs an hour and not a week.' },
    { q: 'How do you check the quality of your own work before you hand it over?', a: 'I compare it with what was asked, point by point. Then I try the unusual cases, not only the normal one, and look at it again after a short break. For important work I ask a colleague to check it. I also say what I did not check, so nobody is surprised later.' },
    { q: 'A tool or system you depend on stops working. What do you do?', a: 'First I check if it is only me or everyone, and what changed. I report it with the exact error and the time, and tell the people who are waiting. While it is being fixed, I use a safe manual way for urgent work. Afterward I make sure that nothing was lost or entered twice.' },
    { q: 'How do you choose between two ways of doing something?', a: 'I write down what matters: time, cost, risk and how easy it is to maintain. Then I compare both ways on those points, and I try the uncertain part on a small example. If they are close, I take the simpler one. I note the reason, so that we can change it later if the facts change.' },
    { q: 'How do you find the cause of a problem that keeps coming back?', a: 'I collect a few real cases and look for what they have in common: time, place, person, input or version. I change one thing at a time, so I know what helped. When I find the cause, I fix that and not only the result. Then I watch it for some time to be sure.' },
    { q: 'How do you document your work?', a: 'I write for the next person who has to do it without me. That means the purpose, the steps, where things are, and what to do when something fails. I keep it short and update it when the work changes. If someone asks me the same question twice, it belongs in the document.' },
    { q: 'How do you keep sensitive information safe in your work?', a: 'I only open what I need and only share it with people who should have it. I use approved systems, strong sign-in and a locked screen, and I never send private data through personal accounts. If I am not sure, I ask first. If something goes wrong, I report it right away.' },
    { q: 'Which part of your daily work would you automate or simplify first?', a: 'I would look for the task that is repeated most, follows clear rules and causes the most small errors. I write down the steps, remove the ones nobody needs, and only then automate. I keep a check at the end, because a fast mistake is still a mistake. Then I measure the time it saves.' },
    { q: 'How do you estimate how long a task will take?', a: 'I split it into parts that I can picture, compare them with similar work, and add time for review and surprises. I give a range and say what it depends on. If I learn something on the first day that changes it, I say so then. After the work I compare, so that my next estimate is better.' },
    { q: 'What do you do when the instructions you get are incomplete or contradict each other?', a: 'I do not guess on the important points. I write down what is clear, list the open questions, and suggest an answer for each, so the other person can simply say yes or no. Meanwhile I start on the part that will not change. Then I confirm the final version in writing.' },
    { q: 'How would you measure if you are doing this job well?', a: 'I would agree with you on two or three simple measures, such as quality, time and how satisfied the people are who use my work. I would look at them every month. I would also ask for feedback directly, because numbers do not show everything.' },
    { q: 'How do you get useful work done in an area you do not know yet?', a: 'I find the person who knows it best and ask them to show me one real case from start to finish. I take notes, do the next one myself, and let them check it. I learn the rest from the documentation when I need it. After a few rounds I can work alone and improve the notes.' },
  ];
  // Questions the future manager likes to ask.
  const MANAGER = [
    { q: 'What do you need from me as your manager to do your best work?', a: 'Clear priorities, honest feedback, and a quick answer when something is blocked and I cannot solve it alone. I like a short regular talk, where I bring my progress, my risks and what I need. In return you will hear about problems from me first, not from someone else.' },
    { q: 'How would your last manager describe you?', a: 'I think my last manager would say [two honest words, such as reliable and calm]. They could count on me to finish what I promised and to say early if something was at risk. They would probably also say that I should [one small thing you are working on], and I am working on that.' },
    { q: 'What are you looking for in your next job?', a: 'Three things. Work that uses what I am good at, a team that is honest with each other, and room to learn and take on more. I do not expect a perfect place. I want to see that my work matters and that people want to make things better.' },
    { q: 'Why are you interested in this job now?', a: 'I have reached a point where I want [what is missing today: more responsibility, a new field, a stable team]. This job offers that, and I can bring experience that helps from the beginning. I am choosing carefully, because I want to stay and build something.' },
    { q: 'What would you do if you joined and found the job was different from what you expected?', a: 'I would first give it a fair chance, because every job looks different from the inside. I would talk with you openly about what I expected and what I see, and ask what the team needs most. Usually the tasks can be adjusted. I would not stay quiet and unhappy.' },
    { q: 'Are you interviewing with other companies?', a: 'I am looking at a small number of jobs that really fit, and [true status, such as "I am in early talks with one other company"]. This one interests me because of the work and the people I have met so far. If my situation changes, I will tell you in good time.' },
    { q: 'How do you decide what to work on when I am not available?', a: 'I go by the goals we agreed on. If something is urgent and can be undone, I decide, do it and write you a short note. If it costs a lot, affects other teams or cannot be undone, I reach someone who is allowed to decide. Later we look at it together, so that I learn how you would do it.' },
    { q: 'What would make you stay here for a long time?', a: 'Good work, fair treatment and the chance to grow. If I see that my ideas are heard and that I learn something every year, I have no reason to look around. I also value a team that helps each other. I prefer to build something over time than to start again every year.' },
    { q: 'Is there anything that worries you about this role?', a: 'Nothing that would stop me. The part I would want to understand better is [one honest question, such as the workload, the on-call time or how the team is set up]. I prefer to ask now, so we both know what to expect. From what I heard today, I am more interested than before.' },
  ];

  // ---- Three rounds, with the same number of questions in each ----
  const ROUNDS = ['Technical Round', 'Behavioral / Competency Round', 'Hiring Manager Round'];
  // w says how large a part is inside its round. Parts with w 0 only fill up what is missing.
  function choose(rounds, n) {
    const seen = new Set();
    return rounds.flatMap((parts, r) => {
      const got = parts.map((s) => ({ ...s, left: s.items.filter(Boolean), take: [] }));
      for (let total = 0; total < n;) {
        const s = got.filter((x) => x.left.length).sort((a, b) => (a.take.length + 1) / (a.w || 1e-6) - (b.take.length + 1) / (b.w || 1e-6))[0];
        if (!s) break;
        const it = s.left.shift(), k = it.q.toLowerCase(); if (seen.has(k)) continue;
        seen.add(k); s.take.push(it); total++;
      }
      return got.filter((s) => s.take.length).flatMap((s) => s.take.map((x) => ({ round: ROUNDS[r], part: s.t, q: x.q, a: x.a, tip: x.tip || '' })));
    });
  }

  // ---- A question about one skill ----
  function skillItems(label, find, P, state) {
    const key = BANK[label] ? label : NEAR[label], list = key && !state.keys.has(key) ? BANK[key] : null;
    const name = prose([{ label }])[0];
    let use;
    if (list) { state.keys.add(key); use = list.map((x) => ({ q: x.q, a: x.a })); } else if (key || state.spare >= FALLBACK.length) return [];
    else { const f = FALLBACK[state.spare++]; use = [{ q: f[0].replace(/\$X/g, name), a: f[1].replace(/\$X/g, name) }]; }
    return use.map((x, i) => {
      if (!P || i) return { ...x, label };
      const ev = pick(P, (t) => find(t).length > 0, 1)[0];
      return { ...x, label, a: ev ? say(x.a, 'Here is an example from my own work. ' + told(ev)) : x.a, tip: ev ? '' : find(P.text).length ? up(name) + ' is on your resume, but no job shows where you used it. Have one example ready.' : up(name) + ' is not in your resume. If they ask, say that first, and then give this answer.' };
    });
  }

  // ---- From a job description ----
  const DUTY = [
    [/\b(lead|manage|supervis|mentor|direct|oversee|hire|coach|head)\w*/i, ['I would start by meeting each person and learning what they work on and what slows them down. Then I would agree on a few clear goals, who owns what, and a short weekly check. I give feedback early, remove blockers, and protect the team from changing priorities. I measure it by what the team delivers and by whether people are growing.', 'I would make the goal and the limits clear, and let the team decide how to get there. I keep the work visible on one board, look at risks every week, and talk to each person alone on a regular basis. When something slips, I ask what got in the way before I ask who was late.']],
    [/\b(troubleshoot|support|resolve|incident|maintain|monitor|operate|on-call|respond|patch|administer)\w*/i, ['I would first learn what normal looks like, so I can see quickly when something is wrong. For each problem I check the effect, restore the service, inform people, and then look for the cause. I write down the fix and automate the ones that repeat. Over time there should be fewer of them, not only faster answers.', 'I would set a regular routine: health checks, planned maintenance and a clear way to report problems. Urgent issues come first, based on how many people are affected. After each larger one I write a short note with the cause and one action, so that the same thing does not happen again.']],
    [/\b(analy|report|evaluat|assess|research|investigat|measure|forecast|audit)\w*/i, ['I would begin with the decision this work supports, because that tells me what matters. Then I check the data or the sources, do a simple first version, and compare it with something we already trust. I give the answer first, then the evidence and the limits. If it is needed often, I automate it.', 'I would agree on the question, the measure and the deadline with the person who needs it. I collect the facts, look for what does not fit, and test my first idea instead of only defending it. The result is a short recommendation that someone can act on.']],
    [/\b(improv|optimi|automat|streamlin|moderni|migrat|reduc|enhanc|transform)\w*/i, ['I would measure how it works today, so that we can prove the change later. Then I find the part that costs the most time, money or errors and start there. I make the change in small steps, with a way back, and compare the numbers after each one. The people who use it are involved from the start.', 'I would draw the current state with the people who do the work and mark where it waits or breaks. We choose one improvement that is worth it and not too risky, try it on a small part, and then extend it. I write down what changed, so that the gain stays.']],
    [/\b(collaborat|partner|coordinat|liais|stakeholder|cross-functional|work (?:closely )?with|communicat|present)\w*/i, ['I would find out early who is involved, what each group needs and how they like to communicate. We agree on one goal, clear owners and a simple way to share progress. I bring up conflicts early and with options. After meetings I send a short note with the decisions, so everyone has the same picture.', 'I would build the relationship before I need it, with a short talk with each partner in the first weeks. I keep promises small and keep them. When teams want different things, I bring the discussion back to the shared goal and to facts, and make sure someone decides.']],
    [/\b(document|complian|polic|standard|ensure|secur|quality|test|govern|regulat|validat|review)\w*/i, ['I would turn the requirement into a short checklist that fits into daily work, and automate the checks where possible. I explain why it matters, because people follow rules they understand. Then I look at samples regularly, fix gaps quickly and keep the proof in one place, so an audit is not a special event.', 'I would first find the biggest risk and cover that before the details. I agree with the team on what good looks like, build the check into the process, and not add it at the end. If something does not pass, we fix the cause and update the standard when it is unclear.']],
    [/\b(sell|sales|customer|client|market|campaign|brand|account|patient|student|guest)\w*/i, ['I would start by listening, to learn what the person really needs and what worries them. I tell them clearly what I can do and by when, and then I keep that promise. I follow up even when everything went well. I watch a simple measure, such as satisfaction or repeat contact, and learn from each complaint.', 'I would learn who we serve and what they value, from data and from real conversations. I plan a few actions that fit, try them on a small scale, and put more effort in what works. I keep good notes, so the next person on the team can continue without asking again.']],
    [/\b(design|build|develop|creat|implement|architect|deploy|deliver|write|code|engineer|configur|integrat|install|prepar|produc|establish)\w*/i, ['I would first agree on what it must do, who uses it and how we will know it works. Then I make the simplest design that meets the need and check it with the people who will use or run it. I build it in small pieces that can be tested, release gradually, and watch it after the start. I write down the main decisions as I go.', 'I would look at what already exists, so I do not build it twice. I try the riskiest part first in a small test, because that is where surprises come from. Then I plan the rest in steps, with a review at each one, and make sure that it can be supported after it goes live: monitoring, documentation and a way back.']],
    [/./, ['I would ask what a good result looks like, who depends on it and when it is needed. Then I make a short plan, start with the most important part, and show progress early so that we can correct it. I keep notes, so others can follow. At the end I check with the person who asked if it really solved the need.', 'I would learn how it is done today and why. Then I do it once with someone experienced, do it alone with a review, and after that look for a better way. I keep people informed along the way and say early if something is at risk.']],
  ];
  // The tasks in a posting, also when it is written as plain paragraphs.
  function dutiesOf(scope) {
    const out = [];
    for (const l of scope) {
      const only = l.zone !== 'duties'; if (only && words(l.t) <= 25) continue;
      const t = l.t.replace(/^[•\-*·▪●\s\d.)]+/, '');
      for (const part of words(t) > 25 ? t.split(/(?<=[.!?;])\s+/) : [t]) {
        const you = part.match(/^.*?\b(?:you(?:'|’)?(?: wi)?ll(?: be)?|will be responsible for|responsible for|responsibilities include|duties include)\b:?\s+(.*)$/i), s = end(you ? you[1] : part);
        const bits = you ? s.split(/,\s+(?:and\s+)?/) : [];
        if (bits.length >= 3 && bits.every((b) => words(b) >= 2)) { out.push(...bits.map(up)); continue; }
        if ((only && !you) || /^you (?:need|have|must|are)\b/i.test(part) || words(s) < 4 || words(s) > 45 || (!you && (/^(?:we|our|this|the|as|at|are|is|about|join|if|in|you|your|knowledge|experience|strong|must|\d|a|an)\b/i.test(s) || /\b(?:we are|we're|is looking|is seeking|is hiring|years?)\b/i.test(s)))) continue;
        out.push(up(s));
      }
    }
    return [...new Set(out)];
  }
  function fromJob({ jd, jobTitle = '', company = '', resume = '', file = null, perRound = 10, now = new Date() }) {
    const { lines, terms } = A.findTerms(jd, jobTitle, company), P = words(resume) >= 40 ? person(resume, file, now) : null;
    const hard = terms.filter((t) => t.kind === 'hard' && !(t.generic && /(?:manager|engineer|analyst|developer|director|specialist|assistant|associate|coordinator|lead|nurse|teacher|officer|administrator|architect|consultant)s?$/i.test(t.label))), known = hard.filter((t) => !t.generic), scope = lines.filter((l) => !l.head && l.zone !== 'noise');
    const name = jobTitle || 'this role', at = company ? ' at ' + company : '', us = company || 'your team', top = prose(known).slice(0, 3);
    const mine = P ? known.filter((t) => t.find(P.text).length) : [], both = prose(mine).slice(0, 3), best = (n) => pick(P, () => true, n, (p) => worth(p.t, terms));
    const duties = dutiesOf(scope);

    const open = [
      P ? { q: 'Tell me about yourself.', a: say(who(P), both.length ? 'My experience includes ' + joinAnd(both) + '.' : '', tellAll(best(1)), 'I applied because this job ' + (both.length ? 'needs that same experience' : 'is the next step I am looking for') + ', and I would like to use it ' + (company ? 'at ' + company : 'on your team') + '.') }
        : { q: 'Tell me about yourself.', a: 'I\'m ' + (jobTitle ? 'a professional in this field' : 'a [your job title]') + ' with [number] years of experience, most recently at [your last employer]. ' + (top.length ? 'The part of my work closest to this job is [the one you know best: ' + top.join(', ') + ']. ' : '') + 'A result I am proud of is [one result, with a number if you have it]. I applied because ' + (jobTitle ? 'the ' + jobTitle + ' job' : 'this role') + at + ' lets me do more of the work I am good at.', tip: 'Add your resume above, and this answer is written from it.' },
      { q: 'Why do you want this job?', a: say('What interests me is the work itself.', top.length ? 'The posting asks for ' + joinAnd(top) + ', and that is the kind of work I want to do every day.' : '', duties[0] ? 'I also noticed this line in the posting: "' + short(duties[0], 20) + '". I like that the job has a clear purpose.' : '', both.length ? 'I already have experience with ' + joinAnd(both) + ', so I can be useful early and still learn.' : 'I can see where I would be useful early and where I would grow.') },
      { q: 'Why ' + (company ? company : 'our company') + '?', a: 'I read about ' + us + ' before I applied, and [one real thing you like: a product, a project or a value] stood out to me. It fits what I look for in a workplace. The job also fits my skills' + (top.length ? ', especially ' + joinAnd(top.slice(0, 2)) : '') + '. So it is a company I want to work for and a job I can do well.', tip: 'Read the company website for ten minutes and fill in the blank.' },
      { q: 'What do you understand about this role?', a: say('As I understand it, ' + (jobTitle ? 'the ' + jobTitle : 'this person') + ' is responsible for ' + (top.length ? 'work around ' + joinAnd(top) : 'the main tasks in the posting') + '.', duties.length ? 'Two tasks stood out to me: "' + duties.slice(0, 2).map((d) => short(d, 16)).join('" and "') + '".' : '', 'I would like to know which of these matters most in the first months, so that I start in the right place.') },
      { q: 'Why should we hire you?', a: P ? say(both.length ? 'You need someone who knows ' + joinAnd(both) + ', and I have worked with ' + (both.length > 1 ? 'them' : 'it') + '.' : 'I bring experience that fits this job.', tellAll(best(2)), 'I learn quickly, I keep people informed, and I finish what I start.') : 'You need someone who can handle ' + (top.length ? joinAnd(top) : 'the work in this posting') + ' and work well with the team. I bring [your strongest related experience], and I can show it with [one result]. I learn quickly, I keep people informed, and I finish what I start. That means you would see useful work from me early.', tip: P ? '' : 'Add your resume above to fill this from your own work.' },
      { q: 'What would you do in your first 90 days?', a: 'In the first month I would listen and learn: the people, the goals, the systems and what is not working. I would also finish one or two small tasks, so I learn by doing. In the second month I would take over my main work' + (top[0] ? ', including ' + joinAnd(top.slice(0, 2)) : '') + '. By the end of the third month I want to have delivered one clear improvement that we agreed on together.' },
    ];

    const state = { keys: new Set(), spare: 0 }, first = [], second = [];
    for (const t of hard) { const [a, ...more] = skillItems(t.label, t.find, P, state); if (a) first.push(a); second.push(...more); }
    const turns = new Map();
    const tasks = duties.map((d) => {
      const k = [1, 3, 99].map((c) => DUTY.findIndex((x) => x[0].test(d.split(/\s+/).slice(0, c).join(' ')))).find((x, i) => i === 2 || x < DUTY.length - 1), n = turns.get(k) || 0;
      if (n >= DUTY[k][1].length) return null;
      turns.set(k, n + 1);
      const near = terms.filter((t) => t.kind !== 'soft' && t.find(d).length), ev = P && near.length ? pick(P, (t) => near.some((x) => x.find(t).length), 1, (p) => worth(p.t, near))[0] : null;
      return { q: (n ? 'You would also be asked to do this: "' : 'The job includes this: "') + short(d, 28) + '". How would you approach it?', a: say(DUTY[k][1][n], ev && 'I can build on similar work. ' + told(ev)) };
    }).filter(Boolean);

    const asked = terms.filter((t) => t.kind === 'soft').map((t) => t.label), soft = [...SOFT.filter((s) => asked.includes(s[0])).sort((a, b) => asked.indexOf(a[0]) - asked.indexOf(b[0])), ...SOFT.filter((s) => !asked.includes(s[0]))];
    const body = scope.map((l) => l.t).join('\n'), need = P ? A.analyze({ jd, jobTitle, company, resume, file, now }) : null;
    const yrs = Math.max(0, ...[...body.matchAll(/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*\+?\s*)?(?:years?|yrs?)/gi)].map((m) => +m[1]).filter((x) => x <= 25));
    const fit = [
      yrs ? { q: 'We ask for ' + yrs + '+ years of experience. How does yours compare?', a: P && P.y ? (P.years >= yrs ? 'My jobs add up to about ' + P.y + ' years, so I meet that. ' : 'My jobs add up to about ' + P.y + (P.y === 1 ? ' year' : ' years') + ', which is less than you ask for, and I want to be open about it. What I can offer is work that is close to this job. ') + tellAll(best(1)) : 'I have [number] years of experience in this kind of work. The most relevant part is [the job or project closest to this role]. Years are only one measure, so I am happy to go through an example in detail, and you can judge the level for yourself.' } : null,
      need && need.terms.some((t) => !t.have && !t.near && t.kind === 'hard' && !t.generic) ? (() => { const m = prose(need.terms.filter((t) => !t.have && !t.near && t.kind === 'hard' && !t.generic)).slice(0, 2); return { q: 'Your resume does not mention ' + joinAnd(m) + '. Is that a problem?', a: 'It is true that ' + joinAnd(m) + (m.length > 1 ? ' are' : ' is') + ' not on my resume, and I do not want to pretend otherwise. ' + (both.length ? 'I do have experience with ' + joinAnd(both) + ', and that gives me a good base. ' : '') + 'I would learn it on a real task with someone from the team, and I would expect to be useful after a few weeks. I can start reading before my first day.' }; })() : null,
    ];
    const items = choose([[
      { t: 'Skills in the posting', w: 11, items: [...first, ...second] },
      { t: 'The daily work', w: 6, items: tasks },
      { t: 'Practical questions', w: 0, items: PRACTICAL },
    ], [
      { t: 'What the posting asks for', w: 6, items: soft.filter((s) => asked.includes(s[0])).map((s) => softItem(s, P)) },
      { t: 'Asked in most interviews', w: 5, items: [HARDER[0], HARDER[1], ...soft.filter((s) => !asked.includes(s[0])).slice(0, 5).map((s) => softItem(s, P)), ...EASY.slice(1), ...soft.filter((s) => !asked.includes(s[0])).slice(5).map((s) => softItem(s, P))] },
    ], [
      { t: 'You and this job', w: 7, items: [...open.slice(0, 5), fit[0], open[5], fit[1], ...MANAGER] },
      { t: 'Before you finish', w: 3, items: [HARDER[3], ASK(top[0], company), HARDER[2], EASY[0], HARDER[4]] },
    ]], perRound);
    return { items, skills: hard.length, duties: duties.length, person: P };
  }

  // ---- From a resume ----
  const KINDS = [
    [/^(?:led|lead|managed|supervised|directed|oversaw|headed|mentored|coached)\b/i, (b) => 'Your resume says "' + b + '". How did you run that work?', 'Add who was involved and one decision you made.', ['When I run work like this, I make the goal clear, give each person something they own, and check progress in small steps.', 'I raise problems early and make sure someone decides, so that the work does not wait.']],
    [/\b(?:migrat|transition|moderni|convert|mov(?:ed|ing) )/i, (b) => 'Tell me about this from your resume: "' + b + '". How did you plan it?', 'Add the order you did it in and how you kept the risk low.', ['For a change like this, I list what depends on what, start with a low-risk part, test it, and keep a way back.', 'I tell the people affected early, so that nothing surprises them.']],
    [/\b(?:reduc|increas|improv|cut|sav|grew|decreas|boost|optimi|faster)\w*.*\d|\d+ ?%/i, (b) => 'Your resume says "' + b + '". How did you get that result?', 'Add how the number was measured.', ['To get a result like this, I measure first, fix the largest cause, and compare the numbers after each change.', 'I keep a change only when the numbers show that it really is better.']],
    [/\b(?:design|architect|built|develop|creat|implement|launch)\w*/i, (b) => 'Walk me through this: "' + b + '". What was your own part?', 'Add one choice you made and why.', ['When I build something, I agree on what it must do first, make the simplest version that works, and improve it with the people who use it.', 'I test in small steps and write down the main decisions, so others can take it over.']],
    [/\b(?:resolv|troubleshoot|troubleshot|support|maintain|monitor|administer)\w*/i, (b) => 'Give me more detail on this line: "' + b + '". What was difficult about it?', 'Add the hardest case and how you solved it.', ['With work like this, I check the effect first, get people working again, and then look for the cause.', 'I write down the fix, so the same problem is quicker to solve next time.']],
    [/./, (b) => 'Can you tell me more about this line on your resume: "' + b + '"?', 'Add one detail that only you know.', ['In this kind of work, I make sure I know what a good result looks like before I start.', 'I keep the people who depend on it informed as I go.']],
  ];
  function fromResume({ resume, file = null, perRound = 10, now = new Date() }) {
    const P = person(resume, file, now), { jobs, me, skills } = P, shownSkills = strong(P, 4), all = () => true;
    const big = (n) => pick(P, all, n, (p) => skills.reduce((s, e) => s + (e.find(p.t).length ? 0.5 : 0), 0));
    const proven = skills.filter((s) => s.proof.length), tops = proven.slice(0, 1);
    // The second strength needs its own example.
    const other1 = tops[0] && proven.find((s) => s !== tops[0] && s.proof.some((x) => !tops[0].find(x.t).length)); if (other1) tops.push(other1);
    const span = (j) => (j.dates ? ' (' + j.dates + ')' : '');
    const open = [
      { q: 'Tell me about yourself.', a: say(who(P), shownSkills.length ? 'My main skills are ' + joinAnd(shownSkills.slice(0, 3)) + '.' : '', tellAll(big(1)), 'Now I am looking for a job where I can use that experience and keep growing.') },
      jobs.length > 1 ? { q: 'Walk me through your resume.', a: say(...jobs.slice(0, 5).reverse().map((j, i, l) => (i === 0 ? 'I will start with ' + (jobs.length > 5 ? 'the last five jobs' : 'the first one') + '. I was ' + role(j) + span(j) + '.' : i === l.length - 1 ? (j.now ? 'Today I am ' : 'Most recently I was ') + role(j) + span(j) + '.' : ['After that I was ', 'Then I worked as '][i % 2].replace('worked as ', j.title ? 'worked as ' : 'was ') + role(j) + span(j) + '.')), shownSkills.length ? 'The ' + (shownSkills.length > 1 ? 'skills that come up most are ' : 'skill that comes up most is ') + joinAnd(shownSkills.slice(0, 3)) + '.' : '') } : null,
      P.points.length ? { q: 'What achievement are you most proud of?', a: say('The one I would choose is this.', tellAll(pick(P, all, 1, (p) => (KINDS[2][0].test(p.t) ? 5 : 0))), 'I am happy to explain how it was done, step by step.'), tip: 'Add why it mattered to the company or the customer.' } : null,
      tops.length ? { q: 'What are your main strengths?', a: say('My first strength is ' + prose([tops[0]])[0] + '.', tellAll(pick(P, (t) => tops[0].find(t).length > 0)), tops[1] ? 'My second is ' + prose([tops[1]])[0] + '. ' + tellAll(pick(P, (t) => tops[1].find(t).length > 0 && !tops[0].find(t).length)) : '', 'I also keep people informed, so nobody is surprised.') } : { q: 'What are your main strengths?', a: say(shownSkills.length ? 'I am strongest in ' + joinAnd(shownSkills.slice(0, 3)) + '.' : '', 'I learn quickly, I finish what I start, and I keep people informed.', tellAll(big(1))) },
    ];

    const history = jobs.slice(0, 6).map((j, n) => {
      const own = P.points.filter((p) => p.j === j).sort((a, b) => b.num - a.num).slice(0, 3); if (!own.length || (!j.org && !j.title)) return null;
      return { q: j.now && !n ? 'What do you do in your current job' + (j.org ? ' at ' + j.org : '') + '?' : 'What did you do ' + (j.org ? 'at ' + j.org : 'as ' + j.title) + (j.org && j.title ? ' as ' + j.title : '') + '?', a: say('I ' + (j.now ? 'work' : 'worked') + (j.title ? ' there as ' + an(j.title) : ' there') + span(j) + '.', ...own.map((p, i) => told(p, i === 0 ? '' : i === 1 ? 'In the same job' : 'On top of that'))) };
    }).filter(Boolean);
    const left = jobs.length ? [{ q: me.now ? 'Why do you want to leave your current job?' : 'Why did you leave ' + (me.org || 'your last job') + '?', a: 'I learned a lot ' + (me.org ? 'at ' + me.org : 'there') + ', and I am ' + (me.now ? 'still on good terms with the team' : 'glad I worked there') + '. ' + (me.now ? 'I am looking for a change because ' : 'I left because ') + '[your real reason in a few words, such as growth, a contract that ended or a move]. What I want next is work where I can use my experience' + (shownSkills.length ? ' with ' + joinAnd(shownSkills.slice(0, 2)) : '') + ' and take the next step.', tip: 'Keep it short and say nothing bad about the employer.' }] : [];
    // Time between jobs of half a year or more
    const times = jobs.map((j) => { const m = (j.dates || '').match(A.RANGE); return m ? { j, a: A.when(m[1], false, now), z: A.when(m[2], true, now) } : null; }).filter((x) => x && x.a && x.z).sort((x, y) => x.a - y.a);
    let latest = null;
    for (const t of times) { if (latest && t.a - latest.z >= 6) left.push({ q: 'There is a gap between ' + (latest.j.org || latest.j.title) + ' and ' + (t.j.org || t.j.title) + '. What did you do in that time?', a: 'Yes, there were about ' + (t.a - latest.z) + ' months between those two jobs. In that time I [what you did: study, family, health, job search or freelance work]. I was ready to start again when I joined ' + (t.j.org || 'as ' + t.j.title) + '.', tip: 'One honest sentence is enough. You do not have to share private details.' }); if (!latest || t.z > latest.z) latest = t; }
    const many = times.filter((t) => t.z - t.a < 15 && !t.j.now).length;
    if (many >= 3) left.push({ q: 'You changed jobs several times. Why?', a: 'That is a fair question. [The real reason, such as contracts with a fixed end, a move or a company that closed.] I learned to understand a new team quickly. Now I am looking for a place where I can stay and build something over a longer time.' });

    const said = new Map();
    const lines = [...P.points].sort((a, b) => (b.num * 2 - b.i * 0.8) - (a.num * 2 - a.i * 0.8)).map((p) => {
      const k = KINDS.find((x) => x[0].test(p.t)), how = k[3][said.get(k) || 0]; said.set(k, (said.get(k) || 0) + 1);
      const mate = P.points.find((o) => o !== p && o.j === p.j && !o.told && skills.some((s) => s.find(o.t).length && s.find(p.t).length)) || P.points.find((o) => o !== p && o.j === p.j && !o.told);
      if (mate) mate.told = true;
      const when = p.j.title && p.j.org ? 'This was in my job as ' + p.j.title + ' at ' + p.j.org + (p.j.dates ? ', ' + p.j.dates : '') + '.' : p.j.project ? 'This was in my project "' + p.j.project + '".' : p.j.org ? 'This was at ' + p.j.org + '.' : '';
      return { q: k[1](short(p.t, 26)), a: say(when, told(p, when ? '' : undefined), mate ? told(mate, p.j.project ? 'In the same project' : 'In the same job') : '', how), tip: k[2] };
    });

    const shownIn = new Set(), state = { keys: new Set(), spare: 0 }, listed = skills.filter((s) => !s.proof.length), later = [], deep = [], used = [], bare = [];
    for (const s of proven) {
      const n = prose([s])[0], ev = pick(P, (t) => s.find(t).length > 0, 2);
      if (!ev.every((p) => shownIn.has(p))) used.push({ q: 'Where have you used ' + n + '?', a: say(tellAll(ev), s.proof.length > 2 ? 'It also comes up in other lines of my resume.' : 'I can go through that example step by step if you like.') });
      ev.forEach((p) => shownIn.add(p));
      if (BANK[s.label] && !state.keys.has(s.label)) { state.keys.add(s.label); BANK[s.label].forEach((x, i) => (i ? later : deep).push({ q: x.q, a: say(x.a, 'I have worked with ' + n + ' myself' + (ev[0] && ev[0].j.org ? ', for example at ' + ev[0].j.org : '') + '.') })); }
    }
    deep.push(...later);
    for (const s of listed) if (BANK[s.label] && s.find(A.partText(P.doc, ['skills'])).length) bare.push({ q: 'You list ' + prose([s])[0] + ' on your resume. ' + BANK[s.label][0].q, a: BANK[s.label][0].a, tip: 'No job on your resume shows ' + prose([s])[0] + '. Have one example ready, or remove it.' });
    used.push(...used.splice(0, Math.min(3, Math.floor(used.length / 2))));
    const mix = []; for (let i = 0; i < Math.max(used.length, deep.length, bare.length); i++) mix.push(deep[i], used[i], bare[i]);

    const study = [
      P.edu[0] ? { q: 'How does your education help you in your work?', a: say('My education is ' + end(P.edu[0].t.replace(/\s+\|\s+/g, ', ')) + '.', 'It gave me the basics and taught me how to learn something difficult on my own.', P.points.length ? 'I have used that in real work since then. ' + tellAll(big(1)) : 'I now want to use that in real work.') } : null,
      ...P.certs.slice(0, 3).map((c, i) => { const s = skills.filter((x) => x.find(c).length), ev = s.length ? pick(P, (t) => s.some((x) => x.find(t).length))[0] : null; return { q: i ? 'What did you learn from ' + c + '?' : 'Why did you get the ' + c + ' certification?', a: say(i ? 'It gave me a full picture of the subject, also the parts I do not touch every day.' : 'I wanted to check my knowledge against a recognized standard and fill the gaps that daily work leaves.', ev ? 'It is connected to what I do. ' + told(ev) : 'I know that a certificate does not replace experience, so I try to use what I learned in real tasks.') }; }),
    ].filter(Boolean);

    const proof = SOFT.filter((s) => P.points.some((p) => s[3].test(p.t))), other = SOFT.filter((s) => !proof.includes(s));
    const items = choose([[
      { t: 'Your skills', w: 6, items: mix },
      { t: 'Lines on your resume', w: 4, items: lines },
      { t: 'Practical questions', w: 0, items: PRACTICAL },
    ], [
      { t: 'With examples from your resume', w: 6, items: proof.map((s) => softItem(s, P)) },
      { t: 'Asked in most interviews', w: 4, items: [HARDER[0], HARDER[1], ...EASY.slice(1), ...other.map((s) => softItem(s, P))] },
    ], [
      { t: 'You and your experience', w: 4, items: [...open, { q: 'Why should we hire you?', a: say(shownSkills.length ? 'I bring real experience with ' + joinAnd(shownSkills.slice(0, 3)) + '.' : 'I bring experience I can show with examples.', tellAll(big(2)), 'I keep people informed and finish what I start, so you would see useful work early.') }, ...MANAGER] },
      { t: 'Your jobs', w: 3, items: [left[0], history[0], ...left.slice(1), ...history.slice(1)] },
      { t: 'Education and certifications', w: 1, items: study },
      { t: 'Before you finish', w: 2, items: [HARDER[3], ASK('', ''), HARDER[2], EASY[0], HARDER[4]] },
    ]], perRound);
    return { items, person: P, jobs: jobs.length, points: P.points.length, skills: skills.length };
  }

  // Minutes of practice, and how many questions each of the three rounds gets. Never under 10.
  const LENGTHS = { 30: 10, 45: 15, 60: 20 };
  const plan = (min, n) => { const say1 = Math.round(min * 0.7), again = Math.max(1, Math.round(min * 0.2)), last = Math.max(1, min - say1 - again); return [[say1, 'Say every answer out loud once, about ' + Math.max(15, Math.round(say1 * 60 / n / 5) * 5) + ' seconds each. Press "Ready, next" when it feels easy.'], [again, 'Go through the ones you kept for later.'], [last, 'Say the two hardest answers once more.']]; };
  const toText = (items, title) => { const out = [title]; let round = '', n = 0; items.forEach((x) => { if (x.round !== round) { out.push('', '', (round = x.round).toUpperCase()); n = 0; } out.push('', ++n + '. ' + x.q, x.a); }); return out.join('\n'); };
  return { fromJob, fromResume, ROUNDS, LENGTHS, plan, toText, words };
});
