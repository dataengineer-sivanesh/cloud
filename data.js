/* CloudLedger — content database
   Structure: PROVIDERS -> categories -> services
   Add new services by copying an existing service object — the UI builds
   itself entirely from this file, no other code needs to change. */

const PROVIDERS = [
  {
    id: "azure",
    name: "Azure",
    tagline: "Microsoft Azure",
    categories: [
      {
        id: "compute",
        name: "Compute",
        services: [
          {
            id: "vm",
            name: "Virtual Machines",
            summary: "General-purpose IaaS compute — the single biggest line item on most Azure bills.",
            whatItDoes: "Virtual Machines provision on-demand compute capacity across a wide range of VM families (general purpose, memory-optimized, compute-optimized, GPU). You pay per second for the VM size you choose, plus attached managed disks, regardless of actual CPU/memory utilization.",
            bottlenecks: [
              { title: "Oversized SKUs", detail: "Teams default to a 'safe' large SKU (e.g. D8s_v5) instead of right-sizing, leaving 60-80% of provisioned CPU/RAM unused most of the day." },
              { title: "Orphaned VMs", detail: "Dev/test VMs left running 24/7 after a project ends, or stopped-but-not-deallocated VMs that still bill for compute." },
              { title: "Premium disks by default", detail: "Premium SSD attached to every disk even when workloads are I/O-light, doubling storage cost for no throughput benefit." },
              { title: "No reservation coverage", detail: "Steady-state production workloads billed entirely at pay-as-you-go rates instead of committed pricing." },
            ],
            howToAvoid: [
              "Tag every VM with an owner and an expiry/review date at creation time.",
              "Set a policy that non-prod VMs must use auto-shutdown schedules.",
              "Pick disk tier (Standard HDD/SSD vs Premium SSD) based on measured IOPS needs, not habit.",
              "Review Azure Advisor's right-sizing recommendations monthly, not just at budget time.",
            ],
            costOptimization: [
              { title: "Right-size with Azure Advisor + Monitor", detail: "Use 14+ days of CPU/memory/disk metrics to downsize VMs that consistently run under 40% utilization." },
              { title: "Reserved Instances / Savings Plan", detail: "1-year or 3-year reservations cut cost 40-65% for predictable, always-on workloads. Use Savings Plans for flexibility across VM families." },
              { title: "Azure Spot VMs", detail: "Up to 90% discount for interruptible workloads: batch jobs, CI runners, stateless web tiers behind a load balancer." },
              { title: "Auto-shutdown / start-stop automation", detail: "Schedule dev/test VMs to stop nights and weekends — typically a 65% reduction in run-hours for a 9-5 team." },
              { title: "Deallocate, don't just stop", detail: "'Stopped' VMs still bill for reserved compute; 'Stopped (deallocated)' releases the hardware allocation and stops compute billing." },
              { title: "B-series burstable VMs", detail: "For spiky, low-average-CPU workloads (small web apps, dev boxes), burstable VMs bill far less than a fixed general-purpose SKU." },
            ],
            tags: ["Right-sizing", "Reserved Instances", "Spot", "Auto-shutdown"],
          },
          {
            id: "aks",
            name: "Azure Kubernetes Service (AKS)",
            summary: "Managed Kubernetes — cost hides in idle node pools and over-provisioned requests.",
            whatItDoes: "AKS manages the Kubernetes control plane for free and bills only for the underlying VM node pools, disks, and load balancers that back your cluster.",
            bottlenecks: [
              { title: "Idle node pools", detail: "Fixed-size node pools sized for peak load run 24/7 even though evening/weekend traffic is a fraction of peak." },
              { title: "Pod requests >> actual usage", detail: "Developers set generous CPU/memory requests 'to be safe,' which the scheduler honors, forcing extra nodes to be provisioned even though real usage is low." },
              { title: "Multiple environments, no shared capacity", detail: "Separate dev/staging/prod clusters each carry their own minimum node floor instead of sharing spare capacity." },
            ],
            howToAvoid: [
              "Enable the cluster autoscaler on every node pool — never run a fixed node count in production.",
              "Require resource requests to be based on actual profiling, not guesses; review with VPA recommendations.",
              "Use separate node pools for system vs. workload pods so system pods don't force oversized nodes.",
            ],
            costOptimization: [
              { title: "Cluster Autoscaler + node pool scale-to-zero", detail: "Let non-critical node pools (batch, dev) scale to zero nodes when idle." },
              { title: "Spot node pools for stateless workloads", detail: "Run tolerant workloads on Spot node pools for up to 90% savings; keep only stateful/critical pods on on-demand pools." },
              { title: "Vertical Pod Autoscaler (VPA) in recommend mode", detail: "Surfaces real request/limit vs. usage gaps so teams stop over-requesting resources." },
              { title: "Bin-packing / node pool consolidation", detail: "Consolidate small node pools; larger nodes generally have a better usable-to-overhead ratio." },
              { title: "Reserved Instances for the baseline", detail: "Reserve the steady-state minimum node count; let autoscaler add on-demand/Spot nodes only for burst." },
            ],
            tags: ["Autoscaling", "Spot", "Right-sizing"],
          },
        ],
      },
      {
        id: "storage",
        name: "Storage",
        services: [
          {
            id: "blob",
            name: "Storage Accounts (Blob)",
            summary: "Object storage — the tier and lifecycle policy matter more than the raw GB price.",
            whatItDoes: "Blob Storage stores unstructured data (backups, logs, media, data lake files) across Hot, Cool, Cold, and Archive tiers, each with different storage cost vs. access/retrieval cost trade-offs, plus separate charges for transactions and egress.",
            bottlenecks: [
              { title: "Everything in the Hot tier", detail: "Logs and backups that are rarely read after 30 days stay in Hot tier indefinitely, paying premium storage rates forever." },
              { title: "No lifecycle management", detail: "Without lifecycle rules, data never moves to cheaper tiers or gets deleted, so storage grows unbounded." },
              { title: "Excessive redundancy tier", detail: "GRS/RA-GRS (geo-redundant) applied to data that doesn't need cross-region durability, roughly doubling storage cost." },
              { title: "Small-object transaction costs", detail: "Millions of small files (e.g. IoT telemetry) generate transaction charges that dwarf the storage cost itself." },
            ],
            howToAvoid: [
              "Classify data at creation time by access frequency, not just by 'keep it in case we need it.'",
              "Default new containers to LRS unless there's a genuine compliance/DR reason for GRS.",
              "Batch small writes where possible to reduce transaction counts.",
            ],
            costOptimization: [
              { title: "Lifecycle management policies", detail: "Auto-tier blobs to Cool after 30 days, Archive after 90-180 days, and delete after retention expires — configured once, runs forever." },
              { title: "Match redundancy to actual requirements", detail: "Use LRS for reproducible/non-critical data, reserve GRS/RA-GRS for genuinely business-critical data." },
              { title: "Reserved capacity for Blob Storage", detail: "1 or 3-year reserved capacity for predictable, large, steady-state datasets cuts per-GB cost significantly vs pay-as-you-go." },
              { title: "Right tier for the workload", detail: "Cold/Archive tiers cost far less per GB but charge more for early deletion and retrieval — model total cost including access pattern, not just storage rate." },
            ],
            tags: ["Lifecycle policies", "Tiering", "Redundancy"],
          },
          {
            id: "sql",
            name: "Azure SQL Database",
            summary: "Managed relational database — DTU/vCore sizing and backup retention drive most overspend.",
            whatItDoes: "Azure SQL Database offers a fully managed SQL Server engine billed either by DTU (bundled compute+storage+IO) or vCore model (compute and storage billed separately, reservation-eligible).",
            bottlenecks: [
              { title: "Provisioned for peak, not average", detail: "Databases sized for month-end batch jobs or Black Friday traffic run at that tier all year." },
              { title: "Long backup retention on non-prod", detail: "Point-in-time restore retention set to 35 days on dev/test databases that don't need it." },
              { title: "DTU model for variable workloads", detail: "DTU tiers bundle resources rigidly; vCore + serverless often fits variable workloads better and cheaper." },
            ],
            howToAvoid: [
              "Separate 'always-on production' sizing from burst-only jobs — use elastic pools or scale-out for the latter.",
              "Set backup retention per environment tier (short for dev/test, compliance-driven for prod).",
              "Review DTU/vCore utilization quarterly against actual query load, not against the original sizing estimate.",
            ],
            costOptimization: [
              { title: "Serverless compute tier", detail: "Auto-pauses during inactivity and auto-scales vCores within a range — ideal for dev/test and intermittent-use databases." },
              { title: "Elastic pools", detail: "Pool many databases with unpredictable, non-simultaneous peaks under shared vCore/DTU capacity instead of over-provisioning each one." },
              { title: "Reserved vCore capacity", detail: "1 or 3-year reservations for steady-state production databases, 33-55% cheaper than pay-as-you-go." },
              { title: "Right-size backup retention", detail: "Shorten point-in-time restore windows on non-production databases to the minimum operationally useful period." },
            ],
            tags: ["Serverless", "Elastic pools", "Reserved capacity"],
          },
        ],
      },
      {
        id: "networking",
        name: "Networking",
        services: [
          {
            id: "netegress",
            name: "Bandwidth & NAT Gateway",
            summary: "Data transfer and NAT — the cost that's invisible until the bill arrives.",
            whatItDoes: "Azure charges for outbound (egress) data transfer between regions and to the internet, and for data processed through NAT Gateways and Load Balancers used for outbound connectivity from private subnets.",
            bottlenecks: [
              { title: "Cross-region chatter", detail: "Application tiers split across regions (e.g. app in East US, database in West Europe) generate constant inter-region egress charges." },
              { title: "NAT Gateway for high-throughput workloads", detail: "Large data-processing workloads routed through a NAT Gateway pay per-GB processing charges that scale with volume, often unnoticed until it's large." },
              { title: "Public IP egress instead of Private Link", detail: "Traffic to Azure PaaS services (Storage, SQL) routed over the public internet path instead of a private, often cheaper and faster route." },
            ],
            howToAvoid: [
              "Co-locate tightly coupled tiers (app + database + cache) in the same region and availability zone set.",
              "Model expected data volume through NAT Gateway before deployment, not after the first invoice.",
              "Default to Private Endpoints for traffic to Azure PaaS services in the same region.",
            ],
            costOptimization: [
              { title: "Private Link / Private Endpoints", detail: "Removes egress charges and public internet hops for traffic to Storage, SQL, and other PaaS services in the same region." },
              { title: "Regional architecture review", detail: "Consolidate multi-region designs down to what's actually required for latency/DR — every unnecessary hop is billed egress." },
              { title: "CDN for static content", detail: "Serve static assets from Azure CDN edge locations instead of repeated origin egress for the same files." },
              { title: "Monitor NAT Gateway data processed metric", detail: "Set a budget alert on this specific metric; it's the most commonly-missed line item on Azure bills." },
            ],
            tags: ["Private Link", "Egress", "CDN"],
          },
        ],
      },
    ],
  },
  {
    id: "aws",
    name: "AWS",
    tagline: "Amazon Web Services",
    categories: [
      {
        id: "compute",
        name: "Compute",
        services: [
          {
            id: "ec2",
            name: "EC2",
            summary: "Elastic Compute Cloud — instance family, purchase option, and idle time drive the bill.",
            whatItDoes: "EC2 provides resizable virtual servers billed per second across On-Demand, Reserved, Savings Plans, and Spot purchase options, with cost also depending on instance family generation (e.g. newer Graviton ARM instances vs older x86).",
            bottlenecks: [
              { title: "All On-Demand pricing", detail: "Steady-state production fleets running entirely On-Demand pay full list price with zero commitment discount." },
              { title: "Old instance generations", detail: "Instances left on older generations (e.g. m4 instead of m7g) miss out on better price-performance from newer, often cheaper-per-unit-work hardware." },
              { title: "Idle dev/test fleets", detail: "Auto Scaling groups for non-prod environments kept at a fixed minimum count around the clock." },
              { title: "Unattached EBS volumes and old snapshots", detail: "Volumes left behind after instance termination, and snapshot chains that are never pruned, quietly accumulate storage cost." },
            ],
            howToAvoid: [
              "Require a purchase-option decision (On-Demand/Reserved/Savings Plan/Spot) as part of every workload's launch checklist.",
              "Re-evaluate instance family/generation at each major redeploy — don't just copy the last template.",
              "Attach lifecycle tags to EBS volumes so orphaned ones are flagged automatically.",
            ],
            costOptimization: [
              { title: "Compute Savings Plans", detail: "Commit to $/hour spend (not a specific instance type) for 1 or 3 years for 40-65% discount with far more flexibility than Reserved Instances." },
              { title: "Spot Instances for fault-tolerant workloads", detail: "Batch processing, CI/CD, stateless web tiers, and big-data workloads can run at up to 90% off with proper interruption handling." },
              { title: "Graviton (ARM) instances", detail: "Often 20-40% better price-performance than equivalent x86 instances for compatible workloads." },
              { title: "Auto Scaling with scheduled + dynamic scaling", detail: "Scale non-prod environments to zero outside business hours; scale prod dynamically to actual load rather than static peak sizing." },
              { title: "AWS Compute Optimizer", detail: "Free service that analyzes utilization history and recommends right-sized instance types automatically." },
            ],
            tags: ["Savings Plans", "Spot", "Graviton", "Right-sizing"],
          },
          {
            id: "lambda",
            name: "Lambda",
            summary: "Serverless compute — usually cheap by default, but memory sizing and cold starts can add up at scale.",
            whatItDoes: "Lambda runs code on demand and bills per invocation and per GB-second of memory allocated multiplied by execution duration, with no charge while idle.",
            bottlenecks: [
              { title: "Over-allocated memory", detail: "Memory set far above what the function needs, since CPU scales with memory in Lambda — this directly multiplies GB-second cost." },
              { title: "Inefficient code paths", detail: "Cold starts and unoptimized dependencies increase duration, and duration is billed directly." },
              { title: "Excessive polling architectures", detail: "Functions invoked on tight polling loops instead of event-driven triggers waste invocations." },
            ],
            howToAvoid: [
              "Load-test functions at multiple memory settings and pick the cost-optimal point, not the default.",
              "Prefer event-driven triggers (S3, SQS, EventBridge) over polling wherever the source supports it.",
              "Trim deployment package size and dependencies to reduce cold-start duration.",
            ],
            costOptimization: [
              { title: "AWS Lambda Power Tuning", detail: "Open-source tool that benchmarks a function across memory settings to find the true cost/performance sweet spot." },
              { title: "ARM (Graviton2) architecture", detail: "Switching a Lambda function to arm64 typically cuts compute cost ~20% with no code changes for most runtimes." },
              { title: "Provisioned Concurrency only where needed", detail: "It has its own hourly charge — reserve it for genuinely latency-sensitive endpoints, not every function." },
            ],
            tags: ["Right-sizing", "ARM", "Event-driven"],
          },
        ],
      },
      {
        id: "storage",
        name: "Storage",
        services: [
          {
            id: "s3",
            name: "S3",
            summary: "Object storage — storage class and lifecycle rules matter more than the base per-GB rate.",
            whatItDoes: "S3 stores objects across Standard, Intelligent-Tiering, Standard-IA, Glacier, and Glacier Deep Archive classes, each trading storage cost against retrieval cost and latency, plus separate charges for requests and data transfer out.",
            bottlenecks: [
              { title: "Everything in S3 Standard forever", detail: "Logs, backups, and old application data accumulate in Standard storage indefinitely with no tiering." },
              { title: "No expiration on incomplete multipart uploads", detail: "Failed or abandoned multipart uploads leave orphaned parts that bill for storage but are invisible in normal listings." },
              { title: "Versioning without lifecycle rules", detail: "Versioned buckets keep every prior object version forever, multiplying storage cost silently." },
            ],
            howToAvoid: [
              "Enable S3 Intelligent-Tiering by default on buckets with unpredictable access patterns — no operational overhead, automatic savings.",
              "Set a lifecycle rule to abort incomplete multipart uploads after 7 days on every bucket.",
              "Pair versioning with a lifecycle rule that expires noncurrent versions after a defined window.",
            ],
            costOptimization: [
              { title: "S3 Intelligent-Tiering", detail: "Automatically moves objects between access tiers based on usage with no retrieval fees for the frequent/infrequent tiers." },
              { title: "Lifecycle transitions to Glacier / Deep Archive", detail: "Move logs and backups older than 90 days to Glacier Flexible Retrieval or Deep Archive for up to 95% storage cost reduction." },
              { title: "S3 Storage Lens", detail: "Free built-in dashboard that surfaces exactly which buckets/prefixes are driving cost and growth, org-wide." },
              { title: "Requester Pays / VPC endpoints", detail: "Use S3 VPC Gateway endpoints to avoid NAT Gateway data processing charges for in-region S3 traffic." },
            ],
            tags: ["Intelligent-Tiering", "Lifecycle", "Storage Lens"],
          },
          {
            id: "rds",
            name: "RDS",
            summary: "Managed relational database — instance sizing, Multi-AZ, and storage type drive most of the spend.",
            whatItDoes: "RDS runs managed MySQL, PostgreSQL, MariaDB, Oracle, or SQL Server instances, billed for compute (instance hours), storage (GB-month plus IOPS for provisioned-IOPS volumes), and optional Multi-AZ standby replicas.",
            bottlenecks: [
              { title: "Multi-AZ on non-critical databases", detail: "Multi-AZ roughly doubles compute cost by running a synchronous standby — applied by default even to dev/test databases that don't need HA." },
              { title: "Provisioned IOPS storage where gp3 would do", detail: "io1/io2 storage is charged per provisioned IOPS even when the workload's actual IOPS needs fit comfortably within gp3's baseline." },
              { title: "Idle read replicas", detail: "Read replicas created for a reporting project that's since wound down, left running and billing full instance cost." },
            ],
            howToAvoid: [
              "Reserve Multi-AZ for genuinely production, uptime-critical databases; use single-AZ for dev/test/staging.",
              "Benchmark actual IOPS needs before choosing io1/io2 over gp3, which now covers most general workloads more cheaply.",
              "Set a quarterly review of read replica utilization tied to the project/team that requested it.",
            ],
            costOptimization: [
              { title: "Reserved Instances for RDS", detail: "1 or 3-year reservations for steady-state production databases save 30-60% vs On-Demand." },
              { title: "gp3 storage over io1/io2", detail: "gp3 decouples IOPS/throughput from volume size and is priced lower for most workloads that don't need extreme, sustained high IOPS." },
              { title: "Aurora Serverless v2 for variable workloads", detail: "Scales capacity in fine-grained increments automatically, avoiding both over-provisioning and manual scaling operations." },
              { title: "Stop non-prod instances outside work hours", detail: "RDS instances can be stopped (not just scaled down) for up to 7 days at a time via automation for further dev/test savings." },
            ],
            tags: ["Reserved Instances", "gp3", "Aurora Serverless"],
          },
        ],
      },
      {
        id: "networking",
        name: "Networking",
        services: [
          {
            id: "datatransfer",
            name: "Data Transfer & NAT Gateway",
            summary: "Egress and NAT processing — consistently one of the least understood AWS cost drivers.",
            whatItDoes: "AWS charges for data transferred out to the internet, between regions, and between Availability Zones, plus a per-GB processing fee for any traffic routed through a NAT Gateway, regardless of direction.",
            bottlenecks: [
              { title: "Cross-AZ traffic between app tiers", detail: "Chatty microservices spread across AZs for HA generate inter-AZ transfer charges on every call, even though it's 'internal' traffic." },
              { title: "All egress through a single NAT Gateway", detail: "Large data pipelines routed through NAT Gateway pay both the hourly charge and per-GB data processing fee, which can exceed the compute cost of the job itself." },
              { title: "Public internet path to AWS services", detail: "Traffic to S3, DynamoDB, and other AWS services routed through NAT/internet gateway instead of a free VPC endpoint." },
            ],
            howToAvoid: [
              "Model inter-AZ traffic volume for chatty services before committing to a multi-AZ topology, and consider AZ-aware routing.",
              "Estimate NAT Gateway data-processing cost for any new large data pipeline before launch.",
              "Add VPC Gateway/Interface endpoints as a standard step whenever a VPC-based service talks to S3, DynamoDB, or other supported AWS services.",
            ],
            costOptimization: [
              { title: "VPC Endpoints (Gateway + Interface)", detail: "Gateway endpoints for S3/DynamoDB are free and remove both NAT processing charges and public data transfer for that traffic." },
              { title: "S3 Transfer Acceleration only where justified", detail: "Adds cost — use only for genuinely long-haul, latency-sensitive transfers, not as a default." },
              { title: "Same-AZ placement for latency-insensitive, high-volume pairs", detail: "For components that don't need cross-AZ redundancy, co-locating in one AZ avoids inter-AZ charges entirely." },
              { title: "CloudFront for outbound content", detail: "Cached content served from CloudFront edge locations is cheaper per GB than direct EC2/S3 egress at volume." },
            ],
            tags: ["VPC Endpoints", "CloudFront", "Egress"],
          },
        ],
      },
    ],
  },
  {
    id: "gcp",
    name: "GCP",
    tagline: "Google Cloud Platform",
    categories: [
      {
        id: "compute",
        name: "Compute",
        services: [
          {
            id: "computeengine",
            name: "Compute Engine",
            summary: "VM instances — GCP's automatic discounts help, but idle and oversized VMs still dominate waste.",
            whatItDoes: "Compute Engine provides configurable VMs, including Custom Machine Types that let you specify exact vCPU/RAM instead of a fixed SKU, billed per second with automatic Sustained Use Discounts on qualifying usage.",
            bottlenecks: [
              { title: "Fixed machine types instead of custom", detail: "Teams pick the nearest standard machine type instead of a custom shape, paying for RAM or vCPU they don't use." },
              { title: "Committed Use Discounts left unpurchased", detail: "Steady-state fleets run entirely on-demand despite qualifying for 1 or 3-year committed use discounts of up to 57%." },
              { title: "Persistent Disks over-provisioned", detail: "Disk size (which determines IOPS/throughput on standard PDs) set much larger than data volume just to get more performance headroom." },
            ],
            howToAvoid: [
              "Use Custom Machine Types by default for workloads that don't cleanly fit a standard shape.",
              "Review Recommender's committed-use-discount suggestions before each budget cycle.",
              "Separate disk sizing decisions for capacity vs. performance — use SSD PD or Hyperdisk with explicit IOPS/throughput rather than oversizing a standard disk.",
            ],
            costOptimization: [
              { title: "Committed Use Discounts (CUDs)", detail: "1 or 3-year spend-based or resource-based commitments cut compute cost up to 57% for predictable workloads." },
              { title: "Sustained Use Discounts", detail: "Automatic, no-commitment discount (up to ~30%) applied to VMs that run for a significant portion of the billing month — no action needed, but worth knowing it factors into right-sizing math." },
              { title: "Spot VMs", detail: "Up to 91% discount for fault-tolerant, interruptible workloads like batch processing and CI." },
              { title: "Custom Machine Types + Recommender", detail: "Active Assist's Recommender flags idle or oversized VMs automatically based on real usage history." },
              { title: "Autoscaling Managed Instance Groups", detail: "Scale VM count to load rather than provisioning for peak at all times." },
            ],
            tags: ["Committed Use", "Spot", "Custom shapes", "Autoscaling"],
          },
        ],
      },
      {
        id: "storage",
        name: "Storage",
        services: [
          {
            id: "cloudstorage",
            name: "Cloud Storage",
            summary: "Object storage — storage class and Autoclass save the most with the least effort.",
            whatItDoes: "Cloud Storage offers Standard, Nearline, Coldline, and Archive classes trading storage price against minimum storage duration and retrieval cost, with Autoclass available to automate tier transitions.",
            bottlenecks: [
              { title: "Everything in Standard class", detail: "Backups and infrequently accessed data left in Standard storage, paying the highest per-GB rate with no operational benefit." },
              { title: "Early deletion of Coldline/Archive objects", detail: "Objects moved to Coldline/Archive but deleted before the minimum storage duration incur early-deletion charges that can erase the savings." },
              { title: "No object lifecycle rules", detail: "Buckets accumulate objects indefinitely with no age-based tiering or deletion policy." },
            ],
            howToAvoid: [
              "Enable Autoclass on buckets with unpredictable access patterns instead of manually managing lifecycle rules.",
              "Understand each class's minimum storage duration before setting retention shorter than that window.",
              "Set an explicit lifecycle policy on every bucket at creation, not as an afterthought.",
            ],
            costOptimization: [
              { title: "Autoclass", detail: "Automatically transitions objects between storage classes based on access patterns with no lifecycle rule management and no early-deletion fees." },
              { title: "Lifecycle rules to Nearline/Coldline/Archive", detail: "Age-based transitions for logs and backups can cut storage cost 50-90% for data accessed rarely after creation." },
              { title: "Object Lifecycle deletion policies", detail: "Auto-delete objects past their compliance/retention window instead of relying on manual cleanup." },
            ],
            tags: ["Autoclass", "Lifecycle", "Tiering"],
          },
          {
            id: "bigquery",
            name: "BigQuery",
            summary: "Serverless data warehouse — query and storage pricing models must match your workload shape.",
            whatItDoes: "BigQuery separates storage billing (per GB, cheaper for data untouched 90+ days) from query/compute billing, which is either on-demand (per TB scanned) or capacity-based (reserved slots billed per slot-hour).",
            bottlenecks: [
              { title: "SELECT * on wide tables", detail: "On-demand pricing charges for every byte scanned — unfiltered, unpartitioned queries scan entire tables even when only a few columns/rows are needed." },
              { title: "No partitioning or clustering", detail: "Tables without partitioning force full-table scans for time-ranged queries that could otherwise scan a fraction of the data." },
              { title: "On-demand pricing at high, steady query volume", detail: "Teams with heavy, constant query load stay on per-TB on-demand pricing well past the point where flat-rate slot reservations would be cheaper." },
            ],
            howToAvoid: [
              "Select only needed columns and filter on partition columns as standard practice, not an optimization afterthought.",
              "Partition and cluster large, frequently-queried tables by the columns most commonly filtered on (e.g. date).",
              "Track monthly bytes-scanned trend; when on-demand cost approaches reservation break-even, switch models.",
            ],
            costOptimization: [
              { title: "Partitioning and clustering", detail: "Partition by date and cluster by frequently-filtered columns to cut bytes scanned — often the single biggest cost lever in BigQuery." },
              { title: "Capacity-based (slot) pricing at scale", detail: "Flat-rate or autoscaling slot reservations become cheaper than on-demand once query volume passes a predictable threshold." },
              { title: "Materialized views", detail: "Precompute expensive, frequently-repeated aggregations once instead of rescanning raw data on every query." },
              { title: "Query cost estimation before running", detail: "Use dry-run / bytes-to-be-processed estimates in the console or CLI to catch expensive queries before they execute." },
              { title: "Table expiration for staging/temp datasets", detail: "Set default table expiration on ETL scratch datasets so temporary tables don't silently accumulate storage cost." },
            ],
            tags: ["Partitioning", "Slot reservations", "Materialized views"],
          },
          {
            id: "cloudsql",
            name: "Cloud SQL",
            summary: "Managed MySQL/PostgreSQL/SQL Server — instance tier and HA configuration drive the bulk of cost.",
            whatItDoes: "Cloud SQL runs managed database instances billed for vCPU/RAM tier, storage (with optional auto-growth), and an optional HA configuration that maintains a standby in a second zone.",
            bottlenecks: [
              { title: "HA enabled on non-production instances", detail: "High availability config roughly doubles cost by maintaining a synchronous standby, often turned on by default regardless of environment." },
              { title: "Storage auto-growth with no ceiling", detail: "Auto-increasing storage with no maximum cap can grow unexpectedly from a runaway query or missing cleanup job." },
              { title: "Over-provisioned machine tier", detail: "Instances sized for a hypothetical peak that rarely materializes, sitting at low utilization most of the time." },
            ],
            howToAvoid: [
              "Restrict HA configuration to production environments as policy, not developer choice.",
              "Set a storage auto-growth cap and an alert well before hitting it.",
              "Right-size machine tier from Cloud Monitoring's actual CPU/memory utilization, reviewed quarterly.",
            ],
            costOptimization: [
              { title: "Committed use discounts", detail: "1 or 3-year commitments for steady-state production Cloud SQL instances, similar structure to Compute Engine CUDs." },
              { title: "Right-size + stop dev/test instances", detail: "Cloud SQL instances can be stopped when not in use (dev/test/staging) to avoid compute charges entirely while idle." },
              { title: "Environment-appropriate HA", detail: "Reserve HA (regional) configuration for production; use zonal for dev/test to roughly halve their cost." },
            ],
            tags: ["Committed use", "HA policy", "Right-sizing"],
          },
        ],
      },
    ],
  },
  {
    id: "databricks",
    name: "Databricks",
    tagline: "Lakehouse Platform",
    categories: [
      {
        id: "compute",
        name: "Compute (DBUs)",
        services: [
          {
            id: "clusters",
            name: "All-Purpose & Job Clusters",
            summary: "DBU consumption plus underlying cloud VM cost — cluster type and idle time are the two biggest levers.",
            whatItDoes: "Databricks bills Databricks Units (DBUs) on top of the underlying cloud compute (VM) cost. All-Purpose clusters are for interactive notebooks/BI, Job clusters spin up per-job and terminate automatically, and each has a different DBU rate.",
            bottlenecks: [
              { title: "Interactive work on All-Purpose clusters running scheduled jobs", detail: "All-Purpose DBU rates are notably higher than Job cluster rates — running production pipelines on an All-Purpose cluster pays a premium for no benefit." },
              { title: "No auto-termination", detail: "Interactive clusters left running overnight/weekends because auto-termination wasn't configured or was set too generously." },
              { title: "Oversized clusters for the workload", detail: "Clusters sized for the largest historical job run permanently, even for small, routine queries." },
              { title: "Non-Photon clusters for SQL-heavy workloads", detail: "Skipping Photon (Databricks' vectorized query engine) on SQL/ETL-heavy jobs, which is priced higher per-DBU but often finishes in a fraction of the time, frequently lowering total cost." },
            ],
            howToAvoid: [
              "Route every scheduled/production workload through Job clusters, never All-Purpose, as a hard rule.",
              "Set auto-termination to the shortest reasonable idle window (e.g. 15-30 min) on all interactive clusters.",
              "Benchmark cluster size against actual job runtime data rather than the worst-case historical run.",
              "Test Photon on SQL/DataFrame-heavy jobs and compare total dollar cost, not just DBU rate.",
            ],
            costOptimization: [
              { title: "Job clusters for all scheduled work", detail: "Job clusters are billed at a lower DBU rate and auto-terminate at job completion, eliminating idle spend entirely." },
              { title: "Aggressive auto-termination on interactive clusters", detail: "A 15-30 minute idle timeout on All-Purpose clusters is the single highest-leverage, lowest-effort savings available." },
              { title: "Cluster pools", detail: "Pre-warmed idle instances reduce cluster startup time and cost versus repeatedly provisioning fresh cloud VMs for short jobs." },
              { title: "Spot instances for worker nodes", detail: "Combine Spot workers with on-demand driver nodes for fault-tolerant Spark jobs — Databricks handles worker loss gracefully via Spark's retry model." },
              { title: "Photon for SQL/ETL workloads", detail: "Higher DBU rate but often 2-8x faster execution for applicable workloads — evaluate on total runtime cost, not sticker rate." },
              { title: "Right-size with cluster metrics", detail: "Use the Spark UI and cluster event log to check CPU/memory utilization and downsize instance types accordingly." },
            ],
            tags: ["Job clusters", "Auto-termination", "Photon", "Spot"],
          },
          {
            id: "sqlwarehouse",
            name: "SQL Warehouses",
            summary: "Serverless/classic SQL endpoints for BI — sizing and auto-stop settings determine most of the cost.",
            whatItDoes: "SQL Warehouses provide SQL endpoints for BI tools and dashboards, available as Classic (customer cloud VMs), Pro, or Serverless, each with its own DBU rate and auto-stop/scaling behavior.",
            bottlenecks: [
              { title: "Warehouse sized for peak dashboard load", detail: "A warehouse sized for month-end reporting concurrency runs at that size for routine daily queries too." },
              { title: "Auto-stop disabled or set too long", detail: "Warehouses left running between business hours' worth of gaps because auto-stop is set to a long window or disabled." },
              { title: "Classic instead of Serverless for spiky BI traffic", detail: "Classic warehouses have real (if faster) startup latency, tempting teams to keep them running continuously rather than let them stop between use." },
            ],
            howToAvoid: [
              "Start with a small/medium warehouse and scale up based on observed query queueing, not anticipated peak.",
              "Set auto-stop to the shortest window that doesn't hurt user experience (often 10 minutes is enough).",
              "Evaluate Serverless SQL warehouses for spiky BI traffic — near-instant start eliminates the incentive to keep Classic warehouses always-on.",
            ],
            costOptimization: [
              { title: "Serverless SQL Warehouses", detail: "Near-instant startup removes the operational reason to keep a warehouse running just to avoid cold-start latency." },
              { title: "Auto-stop tuned to real usage patterns", detail: "Short auto-stop windows combined with fast-start Serverless warehouses minimize paid idle time." },
              { title: "Multi-cluster auto-scaling for concurrency spikes", detail: "Scale out only during genuine concurrency spikes (e.g. Monday morning dashboard refreshes) rather than running a permanently large single cluster." },
              { title: "Query result caching", detail: "Repeated identical dashboard queries can be served from cache instead of re-executing against the warehouse." },
            ],
            tags: ["Serverless", "Auto-stop", "Multi-cluster scaling"],
          },
        ],
      },
      {
        id: "storage",
        name: "Storage",
        services: [
          {
            id: "deltalake",
            name: "Delta Lake Storage",
            summary: "Underlying cloud object storage (S3/ADLS/GCS) — table maintenance is the main cost lever here.",
            whatItDoes: "Delta Lake stores table data as Parquet files plus a transaction log on your cloud object storage; storage cost is billed by the underlying cloud provider, but file layout and history retention directly control how much you store and how efficiently it's queried.",
            bottlenecks: [
              { title: "Small file problem", detail: "Frequent small writes (streaming, micro-batches) create huge numbers of tiny files, inflating both storage overhead and query planning time/cost." },
              { title: "Unbounded transaction log / time travel history", detail: "VACUUM never run, so old file versions from time travel accumulate indefinitely, multiplying storage footprint." },
              { title: "No Z-ordering on large, frequently-filtered tables", detail: "Queries scan far more data than necessary because related data isn't co-located within files." },
            ],
            howToAvoid: [
              "Schedule regular OPTIMIZE (file compaction) jobs on tables with frequent small writes.",
              "Run VACUUM on a defined retention schedule that matches actual time-travel/audit needs, not indefinitely.",
              "Apply Z-ordering to large tables on the columns most commonly used in query filters.",
            ],
            costOptimization: [
              { title: "OPTIMIZE + auto-compaction", detail: "Compacts small files into right-sized ones, reducing both storage overhead and the compute cost of scanning many small files." },
              { title: "VACUUM on a defined retention window", detail: "Removes stale data files no longer needed for time travel, directly shrinking storage cost — balance against your audit/rollback requirements." },
              { title: "Z-ordering / liquid clustering", detail: "Co-locates related data so filtered queries scan dramatically less data, cutting both compute time and, on some platforms, storage scan charges." },
              { title: "Lifecycle policies on the underlying cloud storage", detail: "Since Delta files sit on S3/ADLS/GCS, standard cloud lifecycle tiering rules still apply to cold historical partitions." },
            ],
            tags: ["OPTIMIZE", "VACUUM", "Z-ordering"],
          },
        ],
      },
    ],
  },
];
