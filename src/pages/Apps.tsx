import { ArrowRight, Calculator } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function Apps() {
  useDocumentMeta({
    title: 'Apps | AdrianSantos.blog',
    description: 'Simple, practical tools for freelancers, creators, and independent professionals.',
    canonicalPath: '/apps',
    language: 'en',
  });

  return (
    <Layout language="en" mainClassName="page__main--wide">
      <header className="apps-header">
        <p className="apps-header__eyebrow">Practical tools</p>
        <h1>Apps</h1>
        <p>Small tools built to make everyday business decisions clearer.</p>
      </header>

      <section className="apps-list" aria-label="Available apps">
        <article className="app-card">
          <div className="app-card__icon" aria-hidden="true"><Calculator size={24} /></div>
          <div className="app-card__body">
            <p className="app-card__status">Available</p>
            <h2>Freelance Project Pricing Calculator</h2>
            <p>Estimate a sustainable project price from your income goal, costs, capacity, fees, and target margin.</p>
          </div>
          <Link to="/apps/pricing-calculator" className="app-card__link" aria-label="Open the Freelance Project Pricing Calculator">
            Open calculator <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </article>
      </section>
    </Layout>
  );
}
