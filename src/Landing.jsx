import React from 'react';
import './landing.css';

// Only list what the app does today.
const FEATURES = [
  ['Quotes that become invoices', 'When a customer says yes, turn the quote into an invoice without typing it again.'],
  ['See who still owes you', 'Overdue and part-paid invoices are in one list, with the balance and how many days late.'],
  ['Reminders for WhatsApp', 'Copy a polite reminder with the invoice number, balance and due date already filled in.'],
  ['VAT, only if you are registered', 'Switch it on to show VAT and issue credit and debit notes. Leave it off and no VAT is added.'],
  ['Stock and expenses', 'Low-stock warnings, supplier costs, and an estimate of your profit.'],
];

const TRADES = [
  ['Shops', 'Quick sale, barcodes, cash-up and purchase orders'],
  ['Mechanics', 'Job cards with vehicle, mileage and parts, turned into invoices'],
  ['Construction', 'Projects, budgets and billing by milestone'],
  ['Cleaning', 'Sites, staff, checklists and monthly billing'],
  ['Agencies', 'Retainers, hours and margin'],
  ['Freelancers', 'Simple invoicing with a tax set-aside guide'],
];

const QUESTIONS = [
  ['Do I need a card to start?', 'No. You create an account with your email address. You only pay if you choose Pro.'],
  ['What happens after 3 months?', 'You can still see and download your records. Creating new invoices, quotes, sales and job cards needs Pro.'],
  ['Does it work on my phone?', 'Yes. It opens in your browser on a phone, tablet or computer, and your records are saved to your account.'],
  ['I am not registered for VAT. Can I use it?', 'Yes. Leave the VAT setting off and your invoices will not add VAT.'],
  ['How do my customers pay me?', 'Your bank details are on the invoice, so they pay you directly. We do not hold your money.'],
];

export default function Landing({ logo, prices, onSignIn, children }) {
  return (
    <div className="lp">
      <header className="lp-bar">
        <div className="lp-wrap">
          {logo}
          <nav aria-label="Main">
            <a className="lp-wide" href="#features">What it does</a>
            <a className="lp-wide" href="/pricing.html">Pricing</a>
            <a className="lp-wide" href="/guides.html">Guides</a>
            <a href="#account" onClick={onSignIn}>Sign in</a>
          </nav>
        </div>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-wrap">
            <div>
              <h1>Send the invoice. See who still owes you.</h1>
              <p className="lp-lead">Invoices, quotes, stock and expenses for South African businesses, in rand, with VAT when you need it.</p>
              <ul className="lp-points">
                <li>Free for your first 3 months, no card needed</li>
                <li>Send on WhatsApp or save as a PDF</li>
                <li>Tools for shops, mechanics, builders, cleaners and agencies</li>
              </ul>
            </div>
            <div className="lp-card" id="account">{children}</div>
          </div>
        </section>

        <section className="lp-sec" id="features">
          <div className="lp-wrap">
            <h2>From the quote to the money in your bank</h2>
            <div className="lp-rows">
              {FEATURES.map(([name, text]) => <div key={name}><h3>{name}</h3><p>{text}</p></div>)}
            </div>
          </div>
        </section>

        <section className="lp-sec lp-tint">
          <div className="lp-wrap">
            <h2>Start in three steps</h2>
            <ol className="lp-steps">
              <li><strong>Choose your kind of business.</strong> The menu shows the tools you need.</li>
              <li><strong>Add your details.</strong> Your logo, colour and bank details go on every invoice.</li>
              <li><strong>Send your first invoice.</strong> Share it on WhatsApp or save it as a PDF.</li>
            </ol>
          </div>
        </section>

        <section className="lp-sec">
          <div className="lp-wrap">
            <h2>Made for the work you do</h2>
            <div className="lp-rows">
              {TRADES.map(([name, text]) => <div key={name}><h3>{name}</h3><p>{text}</p></div>)}
            </div>
          </div>
        </section>

        <section className="lp-sec lp-tint" id="prices">
          <div className="lp-wrap">
            <h2>One price, with everything in it</h2>
            <div className="lp-prices">
              <div><h3>First 3 months</h3><p className="lp-price">Free</p><p>Everything is included. You can download your records at any time.</p></div>
              <div><h3>Pro</h3><p className="lp-price">R{prices.monthly} a month</p><p>Or R{prices.yearly.toLocaleString('en-US')} a year, which saves you R{prices.monthly * 12 - prices.yearly}. Cancel in Settings.</p></div>
            </div>
          </div>
        </section>

        <section className="lp-sec">
          <div className="lp-wrap">
            <h2>Questions people ask</h2>
            <div className="lp-faq">
              {QUESTIONS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </div>
            <a className="lp-cta" href="#account">Start free</a>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <div className="lp-wrap">
          <nav aria-label="More">
            <a href="/pricing.html">Pricing</a><a href="/guides.html">Guides</a><a href="/tax-invoice-guide.html">What a tax invoice must show</a><a href="/about.html">About</a><a href="/contact.html">Contact</a><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
