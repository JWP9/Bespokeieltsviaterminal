export default function Privacy() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 pt-16">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-navy-800 dark:text-white mb-8">Privacy Policy</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">Effective Date: November 11, 2025</p>

        <div className="prose prose-lg text-gray-700 dark:text-gray-300 space-y-6">
          <p>Bespoke IELTS ("we," "us," or "our") is committed to protecting your privacy and ensuring compliance with the General Data Protection Regulation (GDPR) and other applicable EU data protection laws. This Privacy Policy explains how we collect, use, disclose, and safeguard your personal data when you use our website (bespokeielts.com) and services. By using our site, you consent to these practices.</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">1. Information We Collect</h2>
          <p>We collect the following types of personal data:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Account Information</strong>: Email address, full name, and password when you create an account.</li>
            <li><strong>Usage Data</strong>: Practice responses, progress scores, and session timings (e.g., time spent on tasks).</li>
            <li><strong>Technical Data</strong>: IP address, browser type, device information, and cookies for analytics and functionality.</li>
            <li><strong>Communication Data</strong>: Messages or feedback submitted via forms.</li>
          </ul>
          <p>We do not collect sensitive personal data (e.g., health or financial information) unless voluntarily provided in progress notes.</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">2. How We Use Your Data</h2>
          <p>We use your data to:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Provide and improve services (e.g., personalized practice feedback).</li>
            <li>Send updates or promotional emails (with opt-out).</li>
            <li>Analyze usage for site enhancements.</li>
            <li>Comply with legal obligations.</li>
          </ul>
          <p>Data is processed only for these purposes and retained as long as necessary (e.g., account data until deletion request).</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">3. Legal Basis for Processing</h2>
          <p>Under GDPR:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Consent</strong>: For marketing emails.</li>
            <li><strong>Contract</strong>: For account and practice features.</li>
            <li><strong>Legitimate Interests</strong>: For analytics and site security.</li>
            <li><strong>Legal Obligation</strong>: For compliance.</li>
          </ul>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">4. Sharing Your Data</h2>
          <p>We do not sell your data. We may share it with:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li>Service providers (e.g., Supabase for hosting, email tools like SendGrid) under strict agreements.</li>
            <li>Legal authorities if required.</li>
          </ul>
          <p>No international transfers outside the EEA without safeguards (e.g., Standard Contractual Clauses).</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">5. Your Rights</h2>
          <p>As an EU resident, you have:</p>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Access</strong>: Request your data.</li>
            <li><strong>Rectification</strong>: Correct inaccuracies.</li>
            <li><strong>Erasure</strong>: Delete your data ("right to be forgotten").</li>
            <li><strong>Restriction/Objection</strong>: Limit processing.</li>
            <li><strong>Portability</strong>: Receive data in machine-readable format.</li>
            <li><strong>Withdraw Consent</strong>: Anytime, without affecting prior processing.</li>
          </ul>
          <p>To exercise rights, email <a href="mailto:support@bespokeielts.com" className="text-teal-600 underline">support@bespokeielts.com</a>. We respond within 1 month.</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">6. Cookies and Tracking</h2>
          <p>We use essential cookies for functionality and analytics cookies (Google Analytics) for improvement. You can manage preferences via browser settings. For details, see our Cookie Policy (linked on site).</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">7. Data Security</h2>
          <p>We use encryption, access controls, and regular audits to protect data. In case of a breach, we notify affected users and authorities within 72 hours per GDPR.</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">8. Children's Privacy</h2>
          <p>Our site is not for children under 16. We do not knowingly collect their data.</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">9. Changes to This Policy</h2>
          <p>We may update this policy; changes are posted here with the new effective date. Continued use constitutes acceptance.</p>

          <h2 className="text-2xl font-bold text-navy-800 dark:text-white mt-10">10. Contact Us</h2>
          <p>Questions? Email <a href="mailto:support@bespokeielts.com" className="text-teal-600 underline">support@bespokeielts.com</a>.</p>
        </div>
      </div>
    </div>
  );
}
