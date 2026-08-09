import { SiteNav } from "@/components/website/site-nav";
import { SiteFooter } from "@/components/website/site-footer";

const sections = [
  {
    title: "1. Information We Collect",
    body: [
      "We collect information you provide directly to us when you create an account, launch a campaign, apply to become a contractor, or communicate with us. This may include your name, email address, phone number, business information, and payment details.",
      "When contractors use our mobile tools, we collect GPS location data during active deliveries to provide verified proof-of-delivery to our clients. Location tracking only occurs while a delivery job is in progress.",
      "We automatically collect certain technical information when you use our platform, including your IP address, browser type, device information, and usage data.",
    ],
  },
  {
    title: "2. How We Use Your Information",
    body: [
      "We use the information we collect to operate and improve the FlyerFi platform, including processing campaigns, coordinating deliveries, generating proof-of-delivery reports, and processing payments.",
      "We may use your contact information to send you service-related communications, such as campaign updates, delivery confirmations, and account notifications. You may opt out of marketing communications at any time.",
    ],
  },
  {
    title: "3. Location Data",
    body: [
      "GPS breadcrumb trails collected during deliveries are used to verify distribution and are shared with the client who commissioned the campaign in the form of route maps and heatmaps. Contractors consent to this tracking as a condition of accepting delivery jobs.",
    ],
  },
  {
    title: "4. Sharing of Information",
    body: [
      "We do not sell your personal information. We share information only with service providers who help us operate the platform (such as payment processors and SMS providers), with clients and contractors as needed to fulfill campaigns, and when required by law.",
    ],
  },
  {
    title: "5. Data Security",
    body: [
      "We implement reasonable administrative, technical, and physical safeguards designed to protect your information. However, no method of transmission or storage is completely secure, and we cannot guarantee absolute security.",
    ],
  },
  {
    title: "6. Data Retention",
    body: [
      "We retain your information for as long as your account is active or as needed to provide services, comply with legal obligations, resolve disputes, and enforce our agreements. You may request deletion of your account and associated data by contacting us.",
    ],
  },
  {
    title: "7. Children's Privacy",
    body: [
      "Our services are not directed to individuals under 18, and we do not knowingly collect personal information from children.",
    ],
  },
  {
    title: "8. Changes to This Policy",
    body: [
      "We may update this Privacy Policy from time to time. We will notify you of material changes by posting the updated policy on this page and revising the effective date below.",
    ],
  },
  {
    title: "9. Contact Us",
    body: [
      "If you have questions about this Privacy Policy or our data practices, please contact us through your account dashboard or the contact options on our website.",
    ],
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <div className="max-w-3xl mx-auto px-6 pt-32 pb-24" data-testid="page-privacy">
        <h1 className="text-4xl md:text-5xl font-display font-bold mb-4" data-testid="text-privacy-title">
          Privacy Policy
        </h1>
        <p className="text-muted-foreground mb-12">Effective date: August 8, 2026</p>
        <p className="text-lg text-muted-foreground mb-10">
          FlyerFi (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) respects your privacy. This Privacy
          Policy explains how we collect, use, and protect information when you use our flyer
          distribution platform, whether as a business client, delivery contractor, or resident.
        </p>
        <div className="space-y-10">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-2xl font-display font-bold mb-3">{s.title}</h2>
              {s.body.map((p, i) => (
                <p key={i} className="text-muted-foreground leading-relaxed mb-3">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
