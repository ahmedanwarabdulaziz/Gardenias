import { Box, Container, Typography, Alert } from '@mui/material';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/utils';
import { SITE_CONFIG } from '@/lib/seo/config';

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'Privacy Policy',
    description: 'How Gardenias Healthcare Clinic collects, uses, and protects your personal and health information.',
    url: `${SITE_CONFIG.baseUrl}/privacy`,
    noindex: true,
  });
}

const h2 = { fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '1.4rem', md: '1.7rem' }, color: '#008d80', mt: 5, mb: 2 };
const body = { fontFamily: '"Source Sans Pro", sans-serif', fontSize: '1rem', color: '#444', lineHeight: 1.8, mb: 2 };
const li = { fontFamily: '"Source Sans Pro", sans-serif', fontSize: '1rem', color: '#444', lineHeight: 1.8, mb: 1 };

export default function PrivacyPolicyPage() {
  return (
    <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: 'white' }}>
      <Container maxWidth="md">
        <Typography component="h1" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.2rem', md: '3rem' }, color: '#008d80', mb: 1 }}>
          Privacy Policy
        </Typography>
        <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#888', mb: 4 }}>
          Last updated: {new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })}
        </Typography>

        <Alert severity="info" sx={{ mb: 4, borderRadius: 2, fontFamily: '"Source Sans Pro", sans-serif' }}>
          This policy is a working draft prepared for launch. Because Gardenias' practitioners are regulated
          health professionals, this document should be reviewed by a lawyer familiar with Ontario&apos;s{' '}
          <em>Personal Health Information Protection Act (PHIPA)</em> before it is relied on as your final policy.
        </Alert>

        <Typography sx={body}>
          Gardenias Healthcare Clinic Inc. (&quot;Gardenias,&quot; &quot;we,&quot; &quot;us&quot;) operates{' '}
          {SITE_CONFIG.baseUrl} and its online booking system. This policy explains what information we collect
          when you use our website or book an appointment, how we use it, who we share it with, and the choices
          available to you.
        </Typography>

        <Typography component="h2" sx={h2}>Information we collect</Typography>
        <Typography sx={body}>When you book an appointment, we collect:</Typography>
        <Box component="ul" sx={{ pl: 3, mb: 2 }}>
          <Typography component="li" sx={li}>Your name, email address, and phone number</Typography>
          <Typography component="li" sx={li}>Any notes you choose to add about your visit, which may include health information relevant to your appointment</Typography>
          <Typography component="li" sx={li}>Payment card details, which are collected and stored directly by our payment processor, Square — Gardenias never sees or stores your full card number</Typography>
        </Box>
        <Typography sx={body}>If you create an optional account, we also store your login email and the name/phone you provide on your profile.</Typography>
        <Typography sx={body}>We automatically collect standard technical information (such as browser type and pages visited) through our hosting and analytics providers, in the same way most websites do.</Typography>

        <Typography component="h2" sx={h2}>How we use your information</Typography>
        <Box component="ul" sx={{ pl: 3, mb: 2 }}>
          <Typography component="li" sx={li}>To schedule, confirm, and manage your appointments</Typography>
          <Typography component="li" sx={li}>To hold a card on file for no-show protection, in line with our cancellation policy</Typography>
          <Typography component="li" sx={li}>To communicate with you about your appointments</Typography>
          <Typography component="li" sx={li}>To maintain the clinical and administrative records our practitioners are required to keep as regulated health professionals</Typography>
          <Typography component="li" sx={li}>To improve our website and services</Typography>
        </Box>
        <Typography sx={body}>We do not sell your personal information, and we do not use your health information for marketing without your explicit consent.</Typography>

        <Typography component="h2" sx={h2}>Who we share it with</Typography>
        <Typography sx={body}>We share information only as needed to run the clinic and the booking system:</Typography>
        <Box component="ul" sx={{ pl: 3, mb: 2 }}>
          <Typography component="li" sx={li}><strong>Square</strong> (Block, Inc.) — processes and stores payment information and booking/appointment records. Square is based in the United States, so payment data may be processed outside Canada.</Typography>
          <Typography component="li" sx={li}><strong>Supabase</strong> — hosts our database and handles account authentication for customers who choose to register.</Typography>
          <Typography component="li" sx={li}><strong>Cloudflare</strong> — hosts images used on our website (staff photos, service images). No personal customer information is stored here.</Typography>
        </Box>
        <Typography sx={body}>We do not share your information with any other third party for their own marketing purposes.</Typography>

        <Typography component="h2" sx={h2}>How long we keep your information</Typography>
        <Typography sx={body}>
          We retain booking and account information for as long as needed to provide our services and to meet
          the record-keeping requirements that apply to regulated health professionals in Ontario, after which it
          is securely deleted or anonymized.
        </Typography>

        <Typography component="h2" sx={h2}>Your rights</Typography>
        <Typography sx={body}>You can:</Typography>
        <Box component="ul" sx={{ pl: 3, mb: 2 }}>
          <Typography component="li" sx={li}>Ask what personal information we hold about you and request a copy</Typography>
          <Typography component="li" sx={li}>Ask us to correct inaccurate information</Typography>
          <Typography component="li" sx={li}>Ask us to delete your account and associated personal information, subject to our legal record-keeping obligations</Typography>
          <Typography component="li" sx={li}>Withdraw consent to future marketing communications at any time</Typography>
        </Box>
        <Typography sx={body}>To exercise any of these rights, contact us using the details below.</Typography>

        <Typography component="h2" sx={h2}>Security</Typography>
        <Typography sx={body}>
          We use industry-standard safeguards — including encrypted connections, access controls limiting who
          can see your data, and a payment processor (Square) that is PCI-DSS compliant — to protect your
          information. No system is completely secure, but we take reasonable steps to protect what you share
          with us.
        </Typography>

        <Typography component="h2" sx={h2}>Cookies</Typography>
        <Typography sx={body}>
          Our website uses essential cookies to keep you signed in if you create an account. We also use Google
          Tag Manager, Google Analytics and Microsoft Clarity to understand how visitors use the site. These
          services set cookies and collect information such as pages visited, clicks, scrolling, device type
          and approximate location; Clarity can replay a visit with typed text hidden. You can block or delete
          cookies in your browser settings.
        </Typography>

        <Typography component="h2" sx={h2}>Changes to this policy</Typography>
        <Typography sx={body}>
          We may update this policy from time to time. The &quot;last updated&quot; date at the top of this page
          reflects the most recent revision.
        </Typography>

        <Typography component="h2" sx={h2}>Contact us</Typography>
        <Typography sx={body}>
          Questions about this policy or your information? Contact us at{' '}
          <a href={`mailto:${SITE_CONFIG.contact.email}`} style={{ color: '#008d80' }}>{SITE_CONFIG.contact.email}</a>{' '}
          or {SITE_CONFIG.contact.phone}, or by mail at {SITE_CONFIG.location.streetAddress},{' '}
          {SITE_CONFIG.location.addressLocality}, {SITE_CONFIG.location.addressRegion}{' '}
          {SITE_CONFIG.location.postalCode}, Canada.
        </Typography>
      </Container>
    </Box>
  );
}
