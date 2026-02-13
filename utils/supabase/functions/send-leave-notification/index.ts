import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

serve(async (req) => {
  const payload = await req.json()
  const { record, old_record, type } = payload

  // Logique de détermination de l'email
  let subject = ""
  let html = ""
  let to = ""

  // CAS 1 : Nouvelle demande (Email pour le Manager)
  if (type === 'INSERT') {
    to = "manager@company.com" // En prod, récupérez l'email du manager via une requête DB
    subject = `New Leave Request: ${record.subject || 'No subject'}`
    html = `<h1>New Request</h1><p>Employee ID ${record.profile_id} has requested leave from ${record.start_date} to ${record.end_date}.</p>`
  }

  // CAS 2 : Statut mis à jour (Email pour l'Employé)
  if (type === 'UPDATE' && record.status !== old_record.status) {
    to = "employee@company.com" // En prod, récupérez l'email de l'employé
    subject = `Leave Request ${record.status.toUpperCase()}`
    html = `<h1>Update on your request</h1><p>Your request from ${record.start_date} is now <strong>${record.status}</strong>.</p>`
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: 'HR App <onboarding@resend.dev>',
      to: [to],
      subject: subject,
      html: html,
    }),
  })

  return new Response(JSON.stringify({ sent: true }), { headers: { 'Content-Type': 'application/json' } })
})