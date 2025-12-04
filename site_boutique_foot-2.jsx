/*
Full single-file project scaffold (React frontend + example Express backend) for a complete e-commerce Boutique Foot.

Instructions:
1) Frontend: paste the `src/App.jsx` content (below) into a React app (Vite / Create React App).
2) Backend: create `server/index.js` (Express) with the code below and set environment variables:
   - STRIPE_SECRET_KEY
   - STRIPE_WEBHOOK_SECRET (optional for webhooks)
   - PAYPAL_CLIENT_ID
   - PAYPAL_CLIENT_SECRET
   - FRONTEND_URL (e.g., http://localhost:5173)
3) Install dependencies: frontend: react, react-dom, stripe-js, @paypal/react-paypal-js, tailwindcss (optional);
   backend: express, stripe, @paypal/checkout-server-sdk, cors, body-parser, dotenv
4) Start backend and frontend. Replace placeholders and test in test mode (Stripe test keys, PayPal sandbox credentials).

Below are the two main code blocks: FRONTEND (React) and BACKEND (Express). Do not forget to secure keys and run HTTPS in production.
*/

// --------------------- FRONTEND: src/App.jsx ---------------------
import React, { useEffect, useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';

const stripePromise = loadStripe(process.env.VITE_STRIPE_PUBLISHABLE_KEY);

export default function App() {
  const [produits, setProduits] = useState(() => {
    const saved = localStorage.getItem('produits');
    return saved ? JSON.parse(saved) : [
      { id: 'p1', nom: 'Maillot PSG', prix: 89, img: 'https://via.placeholder.com/300x200' },
      { id: 'p2', nom: 'Crampons Nike', prix: 130, img: 'https://via.placeholder.com/300x200' },
      { id: 'p3', nom: 'Ballon Adidas', prix: 49, img: 'https://via.placeholder.com/300x200' }
    ];
  });

  const [panier, setPanier] = useState(() => {
    const saved = localStorage.getItem('panier');
    return saved ? JSON.parse(saved) : [];
  });
  const [theme, setTheme] = useState('blue');
  const [adminMode, setAdminMode] = useState(false);

  useEffect(() => { localStorage.setItem('panier', JSON.stringify(panier)); }, [panier]);
  useEffect(() => { localStorage.setItem('produits', JSON.stringify(produits)); }, [produits]);

  function ajouterPanier(p) {
    setPanier(prev => [...prev, p]);
  }

  function supprimerDuPanier(index) {
    setPanier(prev => prev.filter((_, i) => i !== index));
  }

  function viderPanier() {
    setPanier([]);
  }

  function ajouterProduit(prod) {
    setProduits(prev => [{ ...prod, id: 'p' + Date.now() }, ...prev]);
  }

  function supprimerProduit(id) {
    setProduits(prev => prev.filter(p => p.id !== id));
    setPanier(prev => prev.filter(item => item.id !== id));
  }

  const total = panier.reduce((s, p) => s + p.prix, 0);

  async function payerStripe() {
    if (panier.length === 0) return alert('Panier vide');
    const res = await fetch('/api/create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: panier })
    });
    const { sessionId } = await res.json();
    const stripe = await stripePromise;
    await stripe.redirectToCheckout({ sessionId });
  }

  // PayPal buttons will call backend to create an order
  function onApprovePayPal(data, actions) {
    // actions.order.capture() can be used client-side if order was created client-side.
    // We're using server-side creation, so confirm order on server if needed.
    alert('Paiement PayPal effectué (tester via sandbox)');
    viderPanier();
  }

  return (
    <div className={`min-h-screen p-6 bg-gray-100`}>
      <header className="bg-white shadow p-4 rounded-2xl mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold">Boutique Foot</h1>
        <div className="space-x-4">
          <button onClick={() => setAdminMode(m => !m)} className="px-3 py-1 rounded border">Admin</button>
          <span>Panier: {panier.length} articles — {total}€</span>
        </div>
      </header>

      <div className="mb-6">
        <label className="mr-2">Couleur :</label>
        <select value={theme} onChange={e => setTheme(e.target.value)} className="p-2 border rounded">
          <option value="blue">Bleu</option>
          <option value="red">Rouge</option>
          <option value="green">Vert</option>
        </select>
      </div>

      {adminMode && (
        <section className="mb-6 bg-white p-4 rounded shadow">
          <h2 className="text-xl font-semibold">Admin — Gérer les produits</h2>
          <AddProductForm onAdd={ajouterProduit} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            {produits.map(p => (
              <div key={p.id} className="p-3 border rounded">
                <img src={p.img} alt="" className="mb-2 w-full rounded" />
                <div className="font-bold">{p.nom}</div>
                <div>{p.prix}€</div>
                <div className="mt-2">
                  <button onClick={() => supprimerProduit(p.id)} className="px-3 py-1 rounded bg-red-500 text-white">Supprimer</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {produits.map(p => (
          <div key={p.id} className="bg-white p-4 rounded shadow">
            <img src={p.img} alt="" className="rounded mb-3 w-full" />
            <div className="font-bold text-lg">{p.nom}</div>
            <div className="text-gray-700 mb-3">{p.prix}€</div>
            <div className="flex gap-2">
              <button onClick={() => ajouterPanier(p)} className={`flex-1 p-2 rounded text-white bg-${theme}-600`}>Ajouter</button>
            </div>
          </div>
        ))}
      </section>

      <aside className="mt-8 bg-white p-4 rounded shadow">
        <h2 className="text-xl font-semibold">Panier</h2>
        {panier.length === 0 ? <p>Vide</p> : (
          <ul>
            {panier.map((it, i) => (
              <li key={i} className="flex justify-between py-2 border-b items-center">
                <div>{it.nom} — {it.prix}€</div>
                <div className="flex gap-2">
                  <button onClick={() => supprimerDuPanier(i)} className="px-2 py-1 rounded border">Supprimer</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 font-bold">Total: {total}€</div>

        <div className="mt-4 space-y-2">
          <button onClick={payerStripe} className={`w-full p-3 rounded text-white bg-${theme}-600`}>Payer par Carte (Stripe)</button>

          <PayPalScriptProvider options={{ 'client-id': process.env.VITE_PAYPAL_CLIENT_ID || 'test' }}>
            <PayPalButtons
              createOrder={async (_, actions) => {
                // Create order server-side
                const res = await fetch('/api/paypal/create-order', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ items: panier })
                });
                const data = await res.json();
                return data.orderID;
              }}
              onApprove={async (data, actions) => {
                // Capture on server
                const res = await fetch('/api/paypal/capture-order', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ orderID: data.orderID })
                });
                const capture = await res.json();
                alert('Paiement PayPal réussi');
                viderPanier();
              }}
            />
          </PayPalScriptProvider>
        </div>
      </aside>
    </div>
  );
}

function AddProductForm({ onAdd }) {
  const [nom, setNom] = useState('');
  const [prix, setPrix] = useState('');
  const [img, setImg] = useState('https://via.placeholder.com/300x200');

  function submit(e) {
    e.preventDefault();
    if (!nom || !prix) return;
    onAdd({ nom, prix: Number(prix), img });
    setNom(''); setPrix(''); setImg('https://via.placeholder.com/300x200');
  }

  return (
    <form onSubmit={submit} className="mt-3 flex gap-2">
      <input value={nom} onChange={e=>setNom(e.target.value)} placeholder="Nom" className="p-2 border rounded" />
      <input value={prix} onChange={e=>setPrix(e.target.value)} placeholder="Prix" className="p-2 border rounded w-24" />
      <button className="px-3 py-1 rounded bg-green-600 text-white">Ajouter</button>
    </form>
  );
}


// --------------------- BACKEND: server/index.js ---------------------
/* Example Express backend. Save as server/index.js and run with node.

Requirements:
 npm install express stripe @paypal/checkout-server-sdk cors body-parser dotenv

.env file:
 STRIPE_SECRET_KEY=sk_test_...
 PAYPAL_CLIENT_ID=... (sandbox)
 PAYPAL_CLIENT_SECRET=...
 FRONTEND_URL=http://localhost:5173
*/

/*
const express = require('express');
const Stripe = require('stripe');
const paypal = require('@paypal/checkout-server-sdk');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(bodyParser.json());

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);

// PayPal environment and client
function paypalClient() {
  return new paypal.core.PayPalHttpClient(
    new paypal.core.SandboxEnvironment(process.env.PAYPAL_CLIENT_ID, process.env.PAYPAL_CLIENT_SECRET)
  );
}

app.post('/api/create-checkout-session', async (req, res) => {
  const { items } = req.body;
  const line_items = items.map(i => ({ price_data: { currency: 'eur', product_data: { name: i.nom }, unit_amount: Math.round(i.prix * 100) }, quantity: 1 }));
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items,
    mode: 'payment',
    success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.FRONTEND_URL}/cancel`
  });
  res.json({ sessionId: session.id });
});

app.post('/api/paypal/create-order', async (req, res) => {
  const { items } = req.body;
  const request = new paypal.orders.OrdersCreateRequest();
  request.prefer('return=representation');
  request.requestBody({
    intent: 'CAPTURE',
    purchase_units: [{ amount: { currency_code: 'EUR', value: String(items.reduce((s,i)=>s+i.prix,0)) } }]
  });
  const client = paypalClient();
  const order = await client.execute(request);
  res.json({ orderID: order.result.id });
});

app.post('/api/paypal/capture-order', async (req, res) => {
  const { orderID } = req.body;
  const request = new paypal.orders.OrdersCaptureRequest(orderID);
  request.requestBody({});
  const client = paypalClient();
  const capture = await client.execute(request);
  res.json(capture.result);
});

const PORT = process.env.PORT || 4242;
app.listen(PORT, () => console.log('Server listening on', PORT));
*/

// --------------------- EMAIL + PDF (SendGrid / Mailgun + PDFKit) ---------------------
/* Add to backend server/index.js:

1) Install libs:
   npm install @sendgrid/mail pdfkit fs path
   OR for Mailgun:
   npm install mailgun.js form-data

2) Add in index.js after other requires:

const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// For Mailgun instead of SendGrid:
// const formData = require('form-data');
// const Mailgun = require('mailgun.js');
// const mailgun = new Mailgun(formData);
// const mg = mailgun.client({ username: 'api', key: process.env.MAILGUN_API_KEY });


// ---------- Generate Invoice PDF ----------
function generateInvoicePDF(order, filename) {
  const doc = new PDFDocument();
  const filePath = path.join(__dirname, filename);
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);

  doc.fontSize(22).text('Facture - Boutique Foot', { underline: true });
  doc.moveDown();
  doc.fontSize(14).text(`Date: ${new Date().toLocaleDateString()}`);
  doc.text(`Commande ID: ${order.id}`);
  doc.moveDown();
  doc.text('Articles:', { underline: true });
  order.items.forEach(item => {
    doc.text(`${item.nom} — ${item.prix}€`);
  });
  doc.moveDown();
  doc.fontSize(16).text(`Total: ${order.total}€`, { bold: true });

  doc.end();
  return filePath;
}

// ---------- Send email with PDF attached ----------
async function sendConfirmationEmail(to, order, pdfPath) {
  const msg = {
    to,
    from: process.env.SENDGRID_SENDER,
    subject: 'Confirmation de commande - Boutique Foot',
    text: `Merci pour votre commande ! Total: ${order.total}€`,
    attachments: [
      {
        content: fs.readFileSync(pdfPath).toString('base64'),
        filename: 'facture.pdf',
        type: 'application/pdf',
        disposition: 'attachment'
      }
    ]
  };
  await sgMail.send(msg);
}

// ---------- New endpoint called after successful payment ----------
app.post('/api/order/confirm', async (req, res) => {
  try {
    const { email, items } = req.body;
    const total = items.reduce((s, i) => s + i.prix, 0);
    const order = { id: 'ORD-' + Date.now(), items, total };

    const pdfPath = generateInvoicePDF(order, `facture-${order.id}.pdf`);
    await sendConfirmationEmail(email, order, pdfPath);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Email or PDF error' });
  }
});

// End of document
