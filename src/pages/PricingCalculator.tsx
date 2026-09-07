import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { PRICING_TOOLKIT_URL } from '../utils/links';
import { calculatePricing, type PricingInputs } from '../utils/pricingCalculator';

const DEFAULT_INPUTS: PricingInputs = {
  monthlyIncome: 5000,
  monthlyExpenses: 500,
  billableHours: 80,
  projectHours: 20,
  feesPercent: 5,
  profitMarginPercent: 20,
};

type PricingFormValues = Record<keyof PricingInputs, string>;

const DEFAULT_FORM_VALUES: PricingFormValues = Object.fromEntries(
  Object.entries(DEFAULT_INPUTS).map(([key, value]) => [key, String(value)]),
) as PricingFormValues;

const USD = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

interface PricingField {
  key: keyof PricingInputs;
  label: string;
  prefix?: string;
  suffix?: string;
  min: number;
  max?: number;
  step?: number;
}

const FIELDS: PricingField[] = [
  { key: 'monthlyIncome', label: 'Desired monthly income', prefix: '$', min: 0, step: 100 },
  { key: 'monthlyExpenses', label: 'Monthly business expenses', prefix: '$', min: 0, step: 50 },
  { key: 'billableHours', label: 'Billable hours per month', suffix: 'hours', min: 1, step: 1 },
  { key: 'projectHours', label: 'Estimated project hours', suffix: 'hours', min: 1, step: 1 },
  { key: 'feesPercent', label: 'Fees and taxes', suffix: '%', min: 0, max: 99, step: 0.5 },
  { key: 'profitMarginPercent', label: 'Target profit margin', suffix: '%', min: 0, max: 99, step: 1 },
];

function track(name: string, parameters?: Record<string, unknown>) {
  try {
    window.gtag?.('event', name, parameters);
  } catch {
    // Analytics must never interfere with the calculator.
  }
}

export function PricingCalculator() {
  const [formValues, setFormValues] = useState<PricingFormValues>(DEFAULT_FORM_VALUES);
  const hasTrackedUse = useRef(false);
  const result = useMemo(() => calculatePricing({
    monthlyIncome: Number(formValues.monthlyIncome),
    monthlyExpenses: Number(formValues.monthlyExpenses),
    billableHours: Number(formValues.billableHours),
    projectHours: Number(formValues.projectHours),
    feesPercent: Number(formValues.feesPercent),
    profitMarginPercent: Number(formValues.profitMarginPercent),
  }), [formValues]);

  useDocumentMeta({
    title: 'Freelance Project Pricing Calculator | AdrianSantos.blog',
    description: 'Calculate a sustainable freelance project price in USD from your income goal, expenses, billable hours, fees, and target profit margin.',
    canonicalPath: '/apps/pricing-calculator',
    language: 'en',
  });

  const updateInput = (key: keyof PricingInputs, rawValue: string) => {
    setFormValues((current) => ({ ...current, [key]: rawValue }));
    if (!hasTrackedUse.current) {
      hasTrackedUse.current = true;
      track('pricing_calculator_started');
    }
  };

  const reset = () => {
    setFormValues(DEFAULT_FORM_VALUES);
    track('pricing_calculator_reset');
  };

  return (
    <Layout language="en" mainClassName="page__main--wide">
      <article className="pricing-app">
        <Link to="/apps" className="apps-back"><ArrowLeft size={17} aria-hidden="true" /> All apps</Link>
        <header className="pricing-app__header">
          <p className="apps-header__eyebrow">Free calculator</p>
          <h1>Freelance Project Pricing Calculator</h1>
          <p>Find a sustainable price based on your business costs, available time, fees, and profit target.</p>
        </header>

        <div className="pricing-workspace">
          <form className="pricing-form" onSubmit={(event) => event.preventDefault()}>
            <div className="pricing-panel__heading">
              <h2>Your numbers</h2>
              <button type="button" className="icon-action" onClick={reset} aria-label="Reset calculator" title="Reset calculator">
                <RotateCcw size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="pricing-fields">
              {FIELDS.map((field) => (
                <label className="pricing-field" key={field.key}>
                  <span>{field.label}</span>
                  <span className="pricing-field__control">
                    {field.prefix && <span className="pricing-field__affix" aria-hidden="true">{field.prefix}</span>}
                    <input
                      type="number"
                      inputMode="decimal"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={formValues[field.key]}
                      onChange={(event) => updateInput(field.key, event.target.value)}
                      aria-describedby={field.suffix ? `${field.key}-unit` : undefined}
                    />
                    {field.suffix && <span id={`${field.key}-unit`} className="pricing-field__affix">{field.suffix}</span>}
                  </span>
                </label>
              ))}
            </div>
          </form>

          <section className="pricing-results" aria-labelledby="pricing-result-title" aria-live="polite">
            <p className="pricing-results__label" id="pricing-result-title">Recommended project price</p>
            <p className="pricing-results__total">{result ? USD.format(result.recommendedProjectPrice) : '—'}</p>
            <p className="pricing-results__note">USD · before any project-specific costs</p>
            <dl className="pricing-breakdown">
              <div><dt>Minimum sustainable price</dt><dd>{result ? USD.format(result.minimumProjectPrice) : '—'}</dd></div>
              <div><dt>Recommended hourly rate</dt><dd>{result ? USD.format(result.recommendedHourlyRate) : '—'}</dd></div>
              <div><dt>Minimum hourly rate</dt><dd>{result ? USD.format(result.minimumHourlyRate) : '—'}</dd></div>
              <div><dt>Estimated fees</dt><dd>{result ? USD.format(result.estimatedFees) : '—'}</dd></div>
              <div><dt>Estimated profit</dt><dd>{result ? USD.format(result.estimatedProfit) : '—'}</dd></div>
            </dl>
            {!result && <p className="pricing-results__error" role="alert">Enter valid values below 100% for fees and margin.</p>}
          </section>
        </div>

        <aside className="pricing-toolkit" aria-labelledby="pricing-toolkit-title">
          <div>
            <p className="pricing-toolkit__eyebrow">Go beyond the cost formula</p>
            <h2 id="pricing-toolkit-title">Build a complete pricing strategy</h2>
            <p>Compare market benchmarks, customer value, break-even, and Safe, Target, and Premium scenarios for freelance services, SaaS, or digital products.</p>
          </div>
          <a
            href={PRICING_TOOLKIT_URL}
            className="btn btn--primary pricing-toolkit__cta"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('pricing_toolkit_cta_clicked', { source: 'pricing_calculator' })}
          >
            Get the Pricing Toolkit <ExternalLink size={17} aria-hidden="true" />
          </a>
        </aside>

        <p className="pricing-disclaimer">This calculator provides an estimate for planning purposes and is not financial or tax advice.</p>
      </article>
    </Layout>
  );
}
