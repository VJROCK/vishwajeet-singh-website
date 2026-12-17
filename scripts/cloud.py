#!/usr/bin/env python3
"""Build the cloud service pages from the lists in scripts/cloud/.

Run from the site folder after editing a list:  python3 scripts/cloud.py && python3 scripts/seo.py
It writes cloud-services.html, cloud/azure.html, cloud/aws.html and cloud/gcp.html, and the "cloud" part of
assets/site-data.js. Do not edit those pages by hand. It stops if a name in compare.txt is not in a service list.

A service line is:  Name | one-line explanation | step > step > *this service > step | status note (optional)
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "scripts" / "cloud"
ADDED = "2026-12-17T01:28:04Z"
CHECKED = "December 2026"

CATS = {
    "compute": "Compute", "containers": "Containers", "storage": "Storage", "databases": "Databases",
    "analytics": "Data and analytics", "ai": "AI and machine learning", "networking": "Networking",
    "security": "Security and identity", "integration": "Integration and messaging", "devops": "Developer tools and DevOps",
    "monitoring": "Monitoring and management", "migration": "Migration and hybrid cloud", "apps": "Business and app services",
    "iot": "Internet of Things (IoT)", "specialized": "Media, industry and specialized",
}

CLOUDS = {
    "azure": {
        "t": "Azure services", "name": "Microsoft Azure", "short": "Azure", "arch": "Azure architecture",
        "official": "https://azure.microsoft.com/en-us/products/", "guide": "technologies/azure.html",
        "bands": [
            ("Users", [("Web and mobile", "HTTPS"), ("Microsoft Entra ID", "Sign-in")]),
            ("Edge", [("Azure Front Door", "Global entry, CDN"), ("Web Application Firewall", "Blocks attacks"), ("API Management", "Publishes APIs")]),
            ("Application", [("App Service", "Web apps"), ("AKS", "Containers"), ("Azure Functions", "Events")]),
            ("Messaging", [("Service Bus", "Queues"), ("Event Grid", "Events"), ("Event Hubs", "Streams")]),
            ("Data and AI", [("Azure SQL, Cosmos DB", "App data"), ("Blob Storage", "Files"), ("Microsoft Fabric", "Analytics"), ("Microsoft Foundry", "AI")]),
        ],
        "span": "Virtual Network, Key Vault, Azure Policy, Azure Monitor and Defender for Cloud",
    },
    "aws": {
        "t": "AWS services", "name": "Amazon Web Services (AWS)", "short": "AWS", "arch": "AWS architecture",
        "official": "https://docs.aws.amazon.com/", "guide": "technologies/aws.html",
        "bands": [
            ("Users", [("Web and mobile", "HTTPS"), ("Amazon Cognito", "Sign-in")]),
            ("Edge", [("Amazon CloudFront", "Global entry, CDN"), ("AWS WAF", "Blocks attacks"), ("API Gateway", "Publishes APIs")]),
            ("Application", [("Amazon EC2", "Servers"), ("ECS and EKS", "Containers"), ("AWS Lambda", "Events")]),
            ("Messaging", [("Amazon SQS", "Queues"), ("EventBridge", "Events"), ("Kinesis", "Streams")]),
            ("Data and AI", [("RDS, DynamoDB", "App data"), ("Amazon S3", "Files"), ("Amazon Redshift", "Analytics"), ("Amazon Bedrock", "AI")]),
        ],
        "span": "VPC, IAM, KMS, AWS Config, CloudWatch and Security Hub",
    },
    "gcp": {
        "t": "Google Cloud services", "name": "Google Cloud (GCP)", "short": "Google Cloud", "arch": "GCP architecture",
        "official": "https://docs.cloud.google.com/docs/product-list", "guide": "technologies/gcp.html",
        "bands": [
            ("Users", [("Web and mobile", "HTTPS"), ("Identity Platform", "Sign-in")]),
            ("Edge", [("Cloud Load Balancing", "Global entry, CDN"), ("Cloud Armor", "Blocks attacks"), ("Apigee", "Publishes APIs")]),
            ("Application", [("Compute Engine", "Servers"), ("GKE", "Containers"), ("Cloud Run", "Web and events")]),
            ("Messaging", [("Cloud Tasks", "Queues"), ("Eventarc", "Events"), ("Pub/Sub", "Streams")]),
            ("Data and AI", [("Cloud SQL, Firestore", "App data"), ("Cloud Storage", "Files"), ("BigQuery", "Analytics"), ("Agent Platform", "AI")]),
        ],
        "span": "VPC, IAM, Cloud KMS, Organization Policy, Cloud Monitoring and Security Command Center",
    },
}

# Services that already have a full topic on this site under a slightly different name.
ALIAS = {
    "Azure Virtual Machines": "Azure Virtual Machines (VMs)", "Azure Virtual Network": "Virtual networks (VNets)",
    "Azure Data Factory": "Azure Data Factory (ADF)", "Azure Data Lake Storage": "Azure Data Lake Storage Gen2 (ADLS Gen2)",
    "Azure API Management": "Azure API Management (APIM)", "Microsoft Entra ID": "Microsoft Entra ID (Azure Active Directory)",
    "Microsoft Foundry": "Microsoft Foundry (formerly Azure AI Foundry)", "Azure Virtual Desktop": "Azure Virtual Desktop (AVD), formerly Windows Virtual Desktop (WVD)",
    "AWS Identity and Access Management (IAM)": "AWS IAM and Organizations", "AWS Organizations": "AWS IAM and Organizations",
    "Amazon EC2": "Amazon EC2 and Auto Scaling", "Amazon EC2 Auto Scaling": "Amazon EC2 and Auto Scaling",
    "Amazon Elastic Container Service (ECS)": "Amazon ECS and EKS", "Amazon Elastic Kubernetes Service (EKS)": "Amazon ECS and EKS",
    "Amazon RDS": "Amazon RDS and Aurora", "Amazon Aurora": "Amazon RDS and Aurora",
    "Amazon Simple Queue Service (SQS)": "Amazon SQS, SNS and EventBridge", "Amazon Simple Notification Service (SNS)": "Amazon SQS, SNS and EventBridge",
    "Amazon EventBridge": "Amazon SQS, SNS and EventBridge", "AWS Glue": "AWS data analytics: Glue, Athena and Redshift",
    "Amazon Athena": "AWS data analytics: Glue, Athena and Redshift", "Amazon Redshift": "AWS data analytics: Glue, Athena and Redshift",
    "AWS CloudFormation": "AWS CloudFormation and CDK", "AWS Cloud Development Kit (CDK)": "AWS CloudFormation and CDK",
    "BigQuery": "Google BigQuery", "Dataflow": "Google Dataflow", "Cloud Storage": "Google Cloud Storage", "Pub/Sub": "Google Pub/Sub",
    "Cloud Run": "Cloud Run and Google Kubernetes Engine (GKE)", "Google Kubernetes Engine (GKE)": "Cloud Run and Google Kubernetes Engine (GKE)",
}

e = lambda s: html.escape(s, quote=True)


def slug(name):  # the same rule is in main.js
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def read(path):
    """Return [(category, [fields, ...]), ...]."""
    out = []
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        line = line.strip()
        if not line:
            continue
        if line.startswith("## "):
            assert line[3:] in CATS, f"{path.name}:{n} unknown category {line[3:]}"
            out.append((line[3:], []))
        else:
            out[-1][1].append([x.strip() for x in line.split(" | ")])
    return out


def page(root, title, desc, body, scripts=""):
    v = re.search(r"style\.css\?v=(\d+)", (ROOT / "index.html").read_text(encoding="utf-8")).group(1)
    return f"""<!doctype html>
<html lang="en" data-root="{root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)} — Vishwajeet Singh</title>
<meta name="description" content="{e(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{root}assets/style.css?v={v}">
</head>
<body id="top">
<!-- Built by scripts/cloud.py from scripts/cloud/*.txt. Edit those files and run the script again. -->
<header class="topbar"><a class="brand" href="{root}index.html">Vishwajeet Singh</a><a class="pill" href="{root}articles.html">Articles</a><a class="pill" href="{root}index.html#contact">Contact</a></header>
<div class="shell">
<aside class="side" id="side" aria-label="Site pages"></aside>
<main class="main">
{body}
</main>
<aside class="rail" id="rail" aria-label="Topics"></aside>
</div>
<footer class="footer">© 2026 Vishwajeet Singh · Phoenix, Arizona</footer>
<script src="{root}assets/site-data.js?v={v}"></script>
<script src="{root}assets/main.js?v={v}"></script>
<script src="{root}assets/cloud.js?v={v}"></script>
</body>
</html>
"""


def finder(label, placeholder, cats):
    chips = "".join(f'<button type="button" class="small" data-cat="{c}" aria-pressed="false">{e(CATS[c])}</button>' for c in cats)
    return (f'<div class="finder" hidden><label class="sr" for="find">{label}</label><input id="find" type="search" placeholder="{placeholder}">'
            f'<div class="tags"><button type="button" class="small" data-cat="" aria-pressed="true">All</button>{chips}</div>'
            '<p class="count" id="found" role="status"></p></div>')


def flow(steps):
    items = []
    for s in steps:
        me = s.startswith("*")
        items.append(f'<li class="me">{e(s[1:])}</li>' if me else f"<li>{e(s)}</li>")
    return f'<ol class="path" aria-label="Architecture example">{"".join(items)}</ol>'


def bands(c):
    rows = []
    for i, (head, nodes) in enumerate(c["bands"], 1):
        if i > 1:
            rows.append(f'<span class="wire down show c{i}" aria-hidden="true"></span>')
        cells = "".join(f'<div class="node c{i}"><b>{e(a)}</b><small>{e(b)}</small></div>' for a, b in nodes)
        rows.append(f'<div class="band c{i}"><b class="band-h">{e(head)}</b><div class="band-n">{cells}</div></div>')
    return (f'<figure class="flow" aria-label="Architecture diagram: a typical solution on {e(c["short"])}"><div class="bands">{"".join(rows)}</div>'
            f'<div class="span c0"><b>Under every layer</b><small>{e(c["span"])}</small></div></figure>')


def main():
    data_path = ROOT / "assets" / "site-data.js"
    text = data_path.read_text(encoding="utf-8")
    at = text.index("window.SITE = ") + len("window.SITE = ")
    site = json.loads(text[at:].rstrip().rstrip(";"))
    topics = {t["t"]: g["u"] + "#" + t["id"] for g in site["technologies"] for t in g["topics"]}
    for a in ALIAS.values():
        assert a in topics, f"ALIAS points to a missing topic: {a}"

    lists, cloud = {}, []
    for key, c in CLOUDS.items():
        groups = read(SRC / f"{key}.txt")
        ids = [slug(s[0]) for _, g in groups for s in g] + [cat for cat, _ in groups] + ["overview", "find", "found", "top"]
        dup = {i for i in ids if ids.count(i) > 1}
        assert not dup, f"{key}: repeated ids {dup}"
        for _, g in groups:
            for s in g:
                assert len(s) in (3, 4) and s[2].count("*") == 1 and 2 <= len(s[2].split(" > ")) <= 5, f"{key}: check this line: {s}"
        lists[key] = {s[0]: slug(s[0]) for _, g in groups for s in g}
        total = len(lists[key])
        body = [f'''<header class="card">
<div class="meta"><a href="../cloud-services.html">All cloud services</a><span class="chip">{total} services</span><span class="chip">{len(groups)} categories</span></div>
<h1>{e(c["t"])}</h1>
<p class="lede">{total} {e(c["name"])} services in {len(groups)} categories. Each one has a one-line explanation and a small architecture example.</p>
{finder("Find a service", "Find a service, such as database or Kafka…", [x for x, _ in groups])}
</header>
<section class="card" id="overview" data-topic="How it fits together">
<h2>How it fits together</h2>
<p>A typical solution uses one or two services from each layer. Requests enter at the top, and data rests at the bottom.</p>
{bands(c)}
<p>In the examples below, the filled box is the service itself and the other boxes show what usually sits around it.</p>
<div class="tags"><a class="small" href="../architecture/{key}.html">Nine full designs on {e(c["short"])}</a><a class="small" href="../cloud-services.html#compare">Compare with the other clouds</a><a class="small" href="../{c["guide"]}">{e(c["short"])} essentials</a></div>
<p class="byline">Names and status notes were checked against the <a href="{c["official"]}" target="_blank" rel="noopener">official {e(c["short"])} list</a> in {CHECKED}. Some services are in preview or only in certain regions, so check the official page before you choose.</p>
</section>''']
        for cat, g in groups:
            rows = []
            for s in g:
                more = topics.get(s[0]) or topics.get(ALIAS.get(s[0], ""))
                rows.append(f'<article class="svc" id="{slug(s[0])}"><div><h3>{e(s[0])}</h3><p>{e(s[1])}</p>'
                            + (f'<p class="status">{e(s[3])}</p>' if len(s) > 3 else "")
                            + (f'<a class="more" href="../{more}">Full topic<span class="sr">: {e(s[0])}</span></a>' if more else "")
                            + f'</div>{flow(s[2].split(" > "))}</article>')
            body.append(f'<section class="card" id="{cat}" data-topic="{e(CATS[cat])}">\n<h2>{e(CATS[cat])}</h2>\n' + "\n".join(rows) + "\n</section>")
        body.append('<p class="card empty" id="none" hidden>No service matches. Try a shorter word or another category.</p>')
        (ROOT / "cloud").mkdir(exist_ok=True)
        (ROOT / "cloud" / f"{key}.html").write_text(page("../", c["t"], f"{total} {c['name']} services by category, each with a one-line explanation and an architecture example.", "\n".join(body)), encoding="utf-8")
        cloud.append({"t": c["t"], "title": c["t"], "u": f"cloud/{key}.html", "added": ADDED,
                      "summary": f"{total} {c['name']} services, each with a one-line explanation and an architecture example.",
                      "topics": [{"t": CATS[cat], "id": cat, "services": "|".join(s[0] for s in g)} for cat, g in groups]})

    def cell(key, names):
        if names == "-":
            return "<td>No direct match</td>"
        links = []
        for n in names.split("; "):
            assert n in lists[key], f"compare.txt: {n} is not in {key}.txt"
            links.append(f'<a href="cloud/{key}.html#{lists[key][n]}">{e(n)}</a>')
        return "<td>" + "<br>".join(links) + "</td>"

    compare = read(SRC / "compare.txt")
    count = sum(len(g) for _, g in compare)
    total = sum(len(x) for x in lists.values())
    rows = "".join(f'<tr data-cat="{cat}"><td>{e(r[0])}</td>{cell("azure", r[1])}{cell("aws", r[2])}{cell("gcp", r[3])}</tr>\n' for cat, g in compare for r in g)
    body = [f'<header class="card"><h1>Cloud services</h1><p class="lede">{total} services on Azure, AWS and Google Cloud. Each one has a one-line explanation and a small architecture example.</p></header>']
    for key, c in CLOUDS.items():
        entry = next(x for x in cloud if x["u"] == f"cloud/{key}.html")
        tags = "".join(f'<a class="small" href="cloud/{key}.html#{t["id"]}">{e(t["t"])}</a>' for t in entry["topics"])
        body.append(f'<section class="card" id="{key}" data-topic="{e(c["t"])}">\n<h2><a href="cloud/{key}.html">{e(c["t"])}</a></h2>\n<p>{len(lists[key])} services. Choose a category, or open the page and search.</p>\n<div class="tags">{tags}</div>\n</section>')
    body.append(f'''<section class="card" id="compare" data-topic="Same service on each cloud">
<h2>Same service on each cloud</h2>
<p>{count} common needs and the service that covers each one. These are the closest matches and not exact copies, so compare the details before you move a system.</p>
{finder("Find a need or service", "Find a need or service, such as S3 or queue…", [x for x, _ in compare])}
<div class="tablewrap"><table class="clouds-table"><thead><tr><th>Need</th><th>Azure</th><th>AWS</th><th>Google Cloud</th></tr></thead><tbody>
{rows}</tbody></table></div>
<p class="empty" id="none" hidden>Nothing matches. Try a shorter word or another category.</p>
<div class="tags"><a class="small" href="architecture.html">Full designs on all three clouds</a></div>
</section>''')
    (ROOT / "cloud-services.html").write_text(page("", "Cloud services", f"{total} Azure, AWS and Google Cloud services with one-line explanations, architecture examples and a comparison table.", "\n".join(body)), encoding="utf-8")

    site["cloudHub"] = {"t": "All cloud services", "u": "cloud-services.html", "added": ADDED}
    site["cloud"] = cloud
    data_path.write_text(text[:at] + json.dumps(site, indent=2, ensure_ascii=False) + ";\n", encoding="utf-8")
    print(", ".join(f"{k}: {len(v)} services" for k, v in lists.items()) + f", {count} rows compared")


if __name__ == "__main__":
    main()
