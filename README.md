# Mithilesh Kumar Mahato — Programmatic & AdTech portfolio

Production static website for **https://mithileshmahato.in/**, published from
`mithileshtmahato/programmatic` via GitHub Pages. No npm, Git installation, or
build step is required.

- `index.html`: one-page profile, latest supplied experience, portrait, dark/light mode.
- `adtech-lab.html`: tool directory (CampaignOS, ReportFusion, StreamIQ,
  AudienceIQ, DealScope, OptiMind, PulseBI, War Room, Copilot and earlier tools).
- `projects.html`, `dashboard.html`, `kpi-lab.html`: projects, NOVA demo and KPI Lab.
- `academy-hub.html`: learning tracks, roadmap, 117 trackable modules, assessments.
- `academy-login.html`, `my-learning.html`: Firebase Google login and learner progress.
- `programmatic-academy/dv360.html`: advanced DV360 course. Keep its folder.
- `sdf-studio-pro.html`, `sdf-studio.html`: SDF workspace and original/basic builder.

## Publish
Publish from the intended branch and repository root. Preserve `CNAME` and
`.nojekyll`. Use the provided production deployment instructions to configure
Firebase Auth authorized domains and to publish Firestore security rules.
The Firebase web configuration is already included; it identifies the project
and does not contain administrative credentials.

## Optional server features
The local rule-based Copilot and static tools work without a server. Optional
AI uses the separately deployed authenticated Groq gateway. Live CreativeCheck
video QC and LaunchGuard network checks require the existing separately hosted
CreativeCheck backend. Keep its actual HTTPS endpoint in `config.js` if you have it.
GitHub Pages cannot run Python. Never place service-account keys, private API
keys, operator tokens or employer data into this public repository.

Sample files and learning scenarios are for demonstration. Check all publicly
displayed career information and sample data before publishing.
