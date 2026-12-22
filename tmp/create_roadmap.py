from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE

d=Document()
sec=d.sections[0]
sec.top_margin=sec.bottom_margin=Inches(.8)
sec.left_margin=sec.right_margin=Inches(.9)
for st in d.styles:
    if st.type in (WD_STYLE_TYPE.PARAGRAPH,WD_STYLE_TYPE.CHARACTER):
        st.font.name='Calibri'; st.font.size=Pt(11); st.font.color.rgb=RGBColor.from_string('203347')
d.styles['Normal'].paragraph_format.space_after=Pt(5)
for name,size in [('Title',25),('Heading 1',17),('Heading 2',13)]:
    st=d.styles[name]; st.font.size=Pt(size); st.font.bold=True; st.font.color.rgb=RGBColor.from_string('173B59')
    st.paragraph_format.keep_with_next=True
    st.paragraph_format.space_before=Pt(10); st.paragraph_format.space_after=Pt(5)
f=sec.footer.paragraphs[0]; f.add_run('Air Visitor  /  Delivery roadmap     •     ')
field=OxmlElement('w:fldSimple'); field.set(qn('w:instr'),'PAGE'); f._p.append(field)
def p(s): d.add_paragraph(s)
def h(s,n=1): d.add_heading(s,n)
def bullets(items):
    for s in items: d.add_paragraph(s,style='List Bullet')
def table(head,rows,widths):
    t=d.add_table(rows=1,cols=len(head)); t.style='Table Grid'; t.autofit=False
    for c,w in zip(t.columns,widths): c.width=Inches(w)
    for i,x in enumerate(head): t.rows[0].cells[i].text=x
    t.rows[0]._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
    for row in rows:
        cells=t.add_row().cells
        for c,x in zip(cells,row): c.text=x
    for j,row in enumerate(t.rows):
        row._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))
        for c,w in zip(row.cells,widths):
            c.width=Inches(w)
            if j==0:
                sh=OxmlElement('w:shd'); sh.set(qn('w:fill'),'DDEAF3'); c._tc.get_or_add_tcPr().append(sh)
            for para in c.paragraphs:
                para.paragraph_format.space_after=Pt(3)
                if j==0: para.paragraph_format.keep_with_next=True
                for r in para.runs: r.bold=j==0; r.font.size=Pt(10)
    return t
def page(): pass
d.add_heading('Air Visitor',0)
p('Project delivery roadmap')
table(['Document','Planning basis'],[('Status','Proposed plan for project manager review'),('Scope','Phase 1 accommodation marketplace'),('References','DOC-01-BRD v1.0 and SRS-AV-01 v1.0')],[1.5,5.2])
h('1. Delivery approach')
p('Build the interface first with realistic mock data, add validation and access rules, design the database, establish the backend, then integrate complete journeys in the order Admin, Host, Co-host and Traveler. Finish with end-to-end testing, user acceptance and a controlled launch.')
p('The roadmap follows the proposed sequence. Database and API design discussions should begin while screens are being built so the frontend can use agreed data shapes. Security and business rules must be implemented and tested before release.')
h('Scope and priorities',2)
bullets([
 'Must Have covers the Phase 1 marketplace in Galle, Matara and Hambantota, English, USD and EUR, one account per person, role switching, linked inventory, verification, messaging, payments and administration.',
 'Should Have covers seasonal themes, local experiences and the global scalability foundation. Confirm the release decision for these items with the product owner. Global rollout is deferred to Phase 2.',
 'No Could Have features are defined. Listings outside the allowed districts, multiple accounts per person and manual pre-publication approval are excluded.'
])
h('Milestones and ownership')
table(['Stage','Deliverable and exit condition','Proposed owner'],[
 ('1  Assets','Approved asset library, content and scope decisions','Design / Product'),
 ('2  UI','Role-based screen flows with mock data and responsive layouts','Design / Frontend'),
 ('3  Validation','Field, permission and business-rule checklist with tests','Frontend / Product / QA'),
 ('4  Database','Reviewed data model, migrations and locking design','Backend / Lead'),
 ('5  Backend foundation','Running API, authentication, access control and test pipeline','Backend / Lead'),
 ('6  Integration','Working role journeys, connected in agreed order','Frontend / Backend'),
 ('7  Quality','End-to-end, security and integration tests pass','QA / Engineering'),
 ('8  UAT and launch','Product acceptance, deployment and rollback readiness','Product / Lead / Operations'),
 ('9  Operations','Monitoring, incident handling and support handover','Operations / Engineering')
],[1.35,3.55,1.8])
page()
h('2. Assets and design preparation')
bullets([
 'Collect the logo, brand colors, typography, icons, design tokens and approved imagery. Confirm usage rights for property photos, illustrations and map assets.',
 'Prepare sample listings for entire properties, private rooms and shared rooms. Include a multi-unit property with three rooms and one full-property listing.',
 'Collect English copy, house rules, amenities, cancellation policy examples, price breakdown labels, email or notification copy and empty, loading, error and success states.',
 'Confirm the Airbnb property-view reference and required content areas with the product owner. Prepare wireframes, responsive breakpoints and a reusable component library.',
 'Start payment and facial verification vendor onboarding in Week 1 as the BRD recommends. Confirm map provider and calendar integration access. Use mock adapters while approvals are pending.'
])
h('3. Frontend screen inventory')
p('Build reusable components and connect page navigation using mock data. The routes below describe proposed screens and transitions. Final URL names and modal versus page choices can be agreed during design. Include mobile and desktop layouts, loading, empty and error states.')
h('3.1 Shared entry and account',2)
table(['Screen or flow','Navigation and expected content'],[
 ('Entry and authentication','Landing → register or sign in → account home. Include password recovery screens as a proposed account-support flow.'),
 ('Identity verification','Account → NIC or passport, mobile and selfie submission → pending, approved or rejected outcome. Provide an escalation path to admin review.'),
 ('Mode switcher','Account menu → Traveler, Host or authorized Co-host mode without another login. Show only permitted modes. Admin access uses its own provisioned access path.'),
 ('Shared preferences','Profile → edit profile, password and currency preference. English at launch; USD and EUR for prices and payment. Traveler deletion request leads to a request acknowledgment.'),
 ('Notifications and messages','Notification list → linked booking, payment or message. Inbox → conversation with timestamped pre- and post-booking text.')
],[2,4.7])
h('3.2 Admin screens',2)
table(['Page sequence','Screens and actions'],[
 ('Admin sign-in → dashboard','Provisioned admin access, overview of platform activity and links to work queues. Provisioning and authentication policy require confirmation.'),
 ('Accounts → account detail','Search or list travelers and hosts → detail → manage, suspend or deactivate → outcome.'),
 ('Verification queue → case detail','Flagged or escalated submission → restricted identity review → approve or reject → result.'),
 ('Listings → moderation detail','Reported or inappropriate listing queue → listing detail → remove when appropriate → outcome. No pre-publication approval.'),
 ('Disputes → case detail','Complaint or dispute list → case detail → manage resolution under approved policy.'),
 ('Reports → report view','Generate basic platform activity reports and view results. Report definitions and formats remain open.')
],[2,4.7])
page()
h('3.3 Host screens')
table(['Page sequence','Screens and actions'],[
 ('Host dashboard → listings','Overview → listing list with drafts and published listings → detail, edit or remove.'),
 ('Create or edit listing','Property location and district → type and linked rooms → photos and description → amenities and house rules → price and availability → preview → save draft or publish directly after geographic validation.'),
 ('Property → linked inventory','Property detail → full-property and individual room listings → room detail and calendar. Show blocked dates and remaining free rooms.'),
 ('Calendar → availability editor','View date ranges and internal or synced blocks → set availability → save. Calendar connection screen → iCal or Google Calendar → sync status.'),
 ('Bookings → booking detail','Booking list → inquiry or booking detail → reply to traveler, approve request where applicable and manage booking.'),
 ('Messages → conversation','Inbox → timestamped conversation with traveler. Link to related booking or listing.'),
 ('Payouts → payout detail','Payout overview → transaction or payout detail showing net amount and status. Timing and commission remain open.'),
 ('Co-hosts → invitation or access detail','Co-host list → invite → choose Full Control, Messaging, Block Calendar or Handle Bookings → manage existing access.')
],[2,4.7])
h('3.4 Co-host screens')
table(['Page sequence','Screens and actions'],[
 ('Invitation → access confirmation','Open invitation → view assigned property and granted permissions → enter Co-host mode. Confirm invitation lifecycle with product.'),
 ('Property workspace → permitted tools','Property list → property detail → only tools allowed by the grant. Full Control scope requires agreement.'),
 ('Messaging → conversation','With Messaging permission, open inbox → conversation → send timestamped text.'),
 ('Calendar → block dates','With Block Calendar permission, view calendar → select dates → block calendar.'),
 ('Bookings → booking detail','With Handle Bookings permission, view assigned bookings → detail → permitted booking actions. Hide and reject unauthorized actions.')
],[2,4.7])
page()
h('3.5 Traveler screens')
table(['Page sequence','Screens and actions'],[
 ('Discovery → map and results','Search stays → pan or zoom map → available property results within the Southern Province → property detail.'),
 ('Property detail → booking selection','Airbnb-style view with photos, description, amenities, house rules, price breakdown, availability, map and reviews. Select dates, guests and one room, multiple rooms or full property when available.'),
 ('Request-to-Book','Property → inquiry in chat → host reply and approval → booking and payment flow → confirmation. Show a pending state while awaiting approval.'),
 ('Instant Book','Property → dates and guests → full price breakdown → checkout → success or failure → confirmation only after full payment succeeds.'),
 ('Bookings → booking detail','Upcoming or past booking list → detail → applicable cancellation and refund information → outcome. Include reminders and updates.'),
 ('Payments → transaction history','Payment list → transaction detail. Display USD or EUR selected for payment.'),
 ('Wishlist → saved property','Save or remove a stay from property detail → wishlist → open saved listing.'),
 ('Stay completed → review','Past booking → rating and review form → submission → review visible on listing.'),
 ('Account → settings','Profile, password, currency preference and account deletion request. Link to verification status and notification inbox.')
],[2,4.7])
p('Should Have screens for local experiences and seasonal themes should be separately scoped. If experiences are included, add host experience listing and traveler experience discovery and booking alongside accommodation.')
h('Frontend exit gate',2)
p('Review every role journey against the screen inventory. Navigation, responsive layouts, reusable components and all visible states work with mock data. No live backend is needed for this gate.')
page()
h('4. Validation and business rules')
p('Add frontend feedback after the screen flows are reviewed. Enforce all security and business rules again on the server when the backend is integrated.')
table(['Rule area','Checks to implement and test'],[
 ('Accounts and access','Required fields, password rules agreed with product, one account per person, role switching, verified identity and restricted co-host permissions. Define when an account becomes active.'),
 ('Listings and geography','Required listing content, allowed listing types, district validation for Galle, Matara and Hambantota, valid pricing and date ranges. No manual approval before publication.'),
 ('Booking and inventory','Valid dates and guest selection, available room or full property, approval before Request-to-Book proceeds, real-time checkout lock and linked cross-blocking.'),
 ('Payments and cancellations','Full amount in selected USD or EUR, failure handling, property-level refund rules and post-stay net payout. Confirm fee and payout schedule.'),
 ('Verification and moderation','NIC or passport, mobile and selfie inputs, automated matching, flagged manual review, approval or rejection, restricted sensitive records.'),
 ('Messaging and reviews','Authorized participants, timestamped text, post-stay review eligibility and notification events.')
],[1.8,4.9])
p('Exit gate  Product and QA review the rule matrix, error messages and acceptance tests. Unconfirmed rules are tracked as decisions.')
h('5. Database design')
bullets([
 'Model users, roles, role grants, verification submissions, properties, listings, rooms or units, availability blocks, bookings, booking units and external calendar connections.',
 'Model conversations, messages, reviews, wishlists, notifications, transactions, refunds, payouts, co-host invitations, disputes, moderation actions and audit events.',
 'Review relationships, unique constraints, indexes, date-range queries, transaction boundaries and locking for overlapping full-property and room bookings.',
 'Plan encryption and restricted access for KYC records, password hashing, retention and deletion policies, backups and restore tests. Separate sensitive data access from general listing data.',
 'Create an ER diagram, data dictionary, migration plan and seed data. Review the model against the SRS and sample linked-inventory scenarios.'
])
page()
h('6. Backend foundation')
p('Choose the backend framework, database engine and hosting approach with the engineering lead. The existing frontend uses React, Vite and Tailwind CSS. The following folder structure is a proposal for a modular backend.')
for line in [
 'backend/','  src/','    config/          environment and integration settings','    modules/','      auth/          sessions, accounts and roles','      verification/  KYC workflow and review','      properties/    listings, rooms and co-host grants','      availability/  date blocks and locking','      bookings/      request and instant flows','      payments/      transactions, refunds and payouts','      calendars/     iCal and Google adapters','      messaging/     conversations and notifications','      admin/         moderation, disputes and reports','    middleware/      access checks and error handling','  migrations/        schema changes','  tests/             unit and integration tests'
]:
    para=d.add_paragraph(); para.paragraph_format.space_after=Pt(0)
    r=para.add_run(line); r.font.name='Consolas'; r.font.size=Pt(9)
bullets([
 'Set up environment configuration, secret management, local development, migrations, seed data, API contracts, consistent errors and logging.',
 'Implement authentication, password hashing, role and resource authorization, audit logging and secure storage. Decide administrator provisioning before enabling admin access.',
 'Provide mock and live adapters for payment, identity and calendars. Establish automated tests, CI checks, staging and a deployment rollback process.'
])
h('7. Step-by-step integration')
table(['Order','Integrated journey and exit check'],[
 ('1  Admin','Connect admin access, dashboard, accounts, verification review, listing moderation, disputes and reports. Verify access restrictions and audit records.'),
 ('2  Host','Connect listing drafts, geographic validation, publication, pricing, calendar, bookings, messages, co-host invitations and payout views. Verify property ownership.'),
 ('3  Co-host','Connect invitations and grants, scoped property access, messaging, calendar blocking and booking handling. Test each permission and denial.'),
 ('4  Traveler','Connect discovery, listing detail, wishlist, Request-to-Book, Instant Book, checkout, history, cancellations, reviews, profile and notifications. Verify complete journeys.')
],[1.5,5.2])
p('Integrate shared services as needed across these stages. Admin verification review depends on user submissions, and host booking screens depend on booking APIs. Use seeded test accounts and mock adapters until the corresponding journeys are connected.')
page()
h('8. Quality assurance and release')
bullets([
 'Run unit, API, UI and end-to-end tests. Exercise all role switches, permission boundaries, geographic restrictions and direct publication.',
 'Test concurrent checkouts and linked inventory. A full-property booking blocks all rooms. A room booking blocks the full property and leaves other rooms available. Repeat with iCal and Google Calendar blocks.',
 'Test both booking flows, payment success and failure in USD and EUR, cancellations and refunds, post-stay payouts net of the fee, and transaction history.',
 'Test automated and escalated verification, restricted KYC access, password storage, audit logs, messaging, notifications and post-stay reviews.',
 'Run accessibility, responsive UI, security and performance checks. Verify calendar sync latency and conflict handling against agreed policies. External delays remain a risk to the 0% double-booking target.',
 'Complete staging UAT with the product owner. Record defects, retest fixes and obtain sign-off. Confirm backups, monitoring, alerts, incident contacts and rollback before launch.'
])
h('Launch and follow-up',2)
p('Release the Phase 1 scope after acceptance. Monitor booking conflicts, verification coverage, payment failures, calendar sync delays and role-switch success. Review incidents and hand over support procedures to operations.')
table(['Business measure','Target and timing'],[
 ('OBJ-01 Double bookings','0% incident rate at launch across internal and external channels.'),
 ('OBJ-02 Verification','100% of active accounts verified at launch.'),
 ('OBJ-03 Role switching','Successful switches without re-authentication. Target to be confirmed for Q1 post-launch.'),
 ('OBJ-04 Business value','Objective, KPI, target and timeframe to be confirmed.')
],[2,4.7])
h('9. Decisions and dependencies')
bullets([
 'Confirm administrator provisioning, payment gateway and methods, exact platform fee and payout timing. Agree cancellation, refund and dispute policies.',
 'Confirm verification vendor, activation and resubmission rules, sensitive-data retention and account deletion handling.',
 'Agree calendar sync intervals, conflict handling, date boundaries, request expiry and the exact listing layout reference.',
 'Confirm launch date, team capacity, KPI definitions, Should Have priorities and the official sponsor name. Set dates after estimating each stage with the team.'
])
d.core_properties.title='Air Visitor Project Delivery Roadmap'
d.save('Air_Visitor_Project_Roadmap.docx')
