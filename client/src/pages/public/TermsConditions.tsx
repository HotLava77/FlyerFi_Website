import { SiteNav } from "@/components/website/site-nav";
import { SiteFooter } from "@/components/website/site-footer";

const sections = [
  {
    title: "1. Acceptance of Terms",
    body: [
      "By accessing or using the FlyerFi platform, you agree to be bound by these Terms & Conditions. If you do not agree to these terms, you may not use our services.",
    ],
  },
  {
    title: "2. The Service",
    body: [
      "FlyerFi provides a platform that connects businesses with vetted delivery contractors for GPS-verified flyer distribution campaigns. We facilitate campaign creation, printing coordination, distribution tracking, and proof-of-delivery reporting.",
    ],
  },
  {
    title: "3. Accounts",
    body: [
      "You must provide accurate and complete information when creating an account and keep your credentials secure. You are responsible for all activity that occurs under your account. You must be at least 18 years old to use the platform.",
    ],
  },
  {
    title: "4. Client Obligations",
    body: [
      "Clients are responsible for the content of their flyers and campaigns. Flyer content must not be unlawful, deceptive, defamatory, or infringe on the rights of any third party. FlyerFi reserves the right to refuse or cancel any campaign that violates these standards.",
      "Campaign fees are due as specified at the time of ordering. Pricing depends on flyer volume, targeting requirements, and services selected.",
    ],
  },
  {
    title: "5. Contractor Obligations",
    body: [
      "Contractors are independent contractors, not employees of FlyerFi. Contractors agree to complete accepted delivery jobs professionally, comply with all applicable local laws and regulations regarding flyer distribution, and consent to GPS tracking during active jobs for delivery verification.",
      "Payouts to contractors are processed according to the payment schedule shown in the contractor wallet. Fraudulent delivery activity will result in forfeiture of payment and removal from the platform.",
    ],
  },
  {
    title: "6. Prohibited Conduct",
    body: [
      "You may not misuse the platform, including by falsifying delivery data, circumventing tracking, distributing prohibited content, harassing other users, or attempting to interfere with the operation of the service.",
    ],
  },
  {
    title: "7. Intellectual Property",
    body: [
      "The FlyerFi platform, including its software, design, and branding, is owned by FlyerFi and protected by applicable intellectual property laws. Clients retain ownership of their flyer creative and grant FlyerFi a license to use it as needed to provide the service.",
    ],
  },
  {
    title: "8. Disclaimers",
    body: [
      "The service is provided \u201cas is\u201d without warranties of any kind, express or implied. While we verify deliveries through GPS tracking, we do not guarantee specific business outcomes, response rates, or results from any campaign.",
    ],
  },
  {
    title: "9. Limitation of Liability",
    body: [
      "To the maximum extent permitted by law, FlyerFi shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or relating to your use of the service. Our total liability for any claim shall not exceed the amount you paid to us in the twelve months preceding the claim.",
    ],
  },
  {
    title: "10. Termination",
    body: [
      "We may suspend or terminate your access to the platform at any time for violation of these terms. You may close your account at any time by contacting us.",
    ],
  },
  {
    title: "11. Changes to These Terms",
    body: [
      "We may update these Terms & Conditions from time to time. Continued use of the platform after changes take effect constitutes acceptance of the revised terms.",
    ],
  },
  {
    title: "12. Governing Law",
    body: [
      "These terms are governed by the laws of the State of Florida, without regard to its conflict of law principles.",
    ],
  },
  {
    title: "13. Contact Us",
    body: [
      "If you have questions about these Terms & Conditions, please contact us through your account dashboard or the contact options on our website.",
    ],
  },
];

export default function TermsConditions() {
  return (
    <div className="min-h-screen bg-background">
      <SiteNav />
      <div className="max-w-3xl mx-auto px-6 pt-32 pb-24" data-testid="page-terms">
        <h1 className="text-4xl md:text-5xl font-display font-bold mb-4" data-testid="text-terms-title">
          Terms &amp; Conditions
        </h1>
        <p className="text-muted-foreground mb-12">Effective date: August 8, 2026</p>
        <p className="text-lg text-muted-foreground mb-10">
          These Terms &amp; Conditions govern your use of the FlyerFi platform and services. Please
          read them carefully before using our services.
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
