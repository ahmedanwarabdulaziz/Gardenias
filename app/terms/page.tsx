import { Box, Container, Typography, Alert } from '@mui/material';
import { generateMetadata as generateSEOMetadata } from '@/lib/seo/utils';
import { SITE_CONFIG } from '@/lib/seo/config';

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'Terms of Service',
    description: 'The terms that apply to using the Gardenias Healthcare Clinic website and booking system.',
    url: `${SITE_CONFIG.baseUrl}/terms`,
    noindex: true,
  });
}

const h2 = { fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '1.4rem', md: '1.7rem' }, color: '#008d80', mt: 5, mb: 2 };
const body = { fontFamily: '"Source Sans Pro", sans-serif', fontSize: '1rem', color: '#444', lineHeight: 1.8, mb: 2 };
const li = { fontFamily: '"Source Sans Pro", sans-serif', fontSize: '1rem', color: '#444', lineHeight: 1.8, mb: 1 };

export default function TermsOfServicePage() {
  return (
    <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: 'white' }}>
      <Container maxWidth="md">
        <Typography component="h1" sx={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: { xs: '2.2rem', md: '3rem' }, color: '#008d80', mb: 1 }}>
          Terms of Service
        </Typography>
        <Typography sx={{ fontFamily: '"Source Sans Pro", sans-serif', color: '#888', mb: 4 }}>
          Last updated: {new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' })}
        </Typography>

        <Alert severity="info" sx={{ mb: 4, borderRadius: 2, fontFamily: '"Source Sans Pro", sans-serif' }}>
          This is a working draft prepared for launch. Please have a lawyer review it — particularly the
          cancellation, no-show, and liability sections — before relying on it as your final terms.
        </Alert>

        <Typography sx={body}>
          These terms govern your use of {SITE_CONFIG.baseUrl} and our online booking system, operated by
          Gardenias Healthcare Clinic Inc. (&quot;Gardenias,&quot; &quot;we,&quot; &quot;us&quot;). By booking an
          appointment or creating an account, you agree to these terms.
        </Typography>

        <Typography component="h2" sx={h2}>Booking appointments</Typography>
        <Typography sx={body}>
          You can book an appointment as a guest or by creating a free account. Accounts are optional and exist
          only to save your details for faster booking next time — an account is never required to book.
        </Typography>
        <Typography sx={body}>
          To book most services, you&apos;ll be asked to provide a payment card. This card is <strong>not
          charged</strong> at the time of booking — it is held on file as protection against missed
          appointments, in line with our cancellation policy below.
        </Typography>

        <Typography component="h2" sx={h2}>Cancellation &amp; no-show policy</Typography>
        <Typography sx={body}>
          We understand plans change. If you need to cancel or reschedule, please contact us as far in advance
          as possible so we can offer your time slot to another client. Specific notice periods and any
          associated fees for late cancellations or missed appointments (&quot;no-shows&quot;) are set out in
          our cancellation policy, shown during booking and available on request, and may be charged to the card
          held on file for your appointment.
        </Typography>

        <Typography component="h2" sx={h2}>Not a substitute for emergency care</Typography>
        <Typography sx={body}>
          Gardenias offers massage therapy, naturopathic medicine, psychotherapy, acupuncture, osteopathy, and
          reflexology services. These services are not a substitute for emergency medical care. If you are
          experiencing a medical emergency, call 911 or go to your nearest emergency room.
        </Typography>

        <Typography component="h2" sx={h2}>Your responsibilities</Typography>
        <Box component="ul" sx={{ pl: 3, mb: 2 }}>
          <Typography component="li" sx={li}>Provide accurate contact and health information relevant to your appointment</Typography>
          <Typography component="li" sx={li}>Let your practitioner know about any conditions, medications, or concerns that could affect your treatment</Typography>
          <Typography component="li" sx={li}>Arrive on time — late arrival may shorten your session or require rescheduling</Typography>
          <Typography component="li" sx={li}>Keep your account credentials, if you create one, confidential</Typography>
        </Box>

        <Typography component="h2" sx={h2}>Payments</Typography>
        <Typography sx={body}>
          Payments are processed securely through Square. By providing a card, you authorize Gardenias to
          charge that card for services rendered and, where applicable under our cancellation policy, for late
          cancellations or no-shows.
        </Typography>

        <Typography component="h2" sx={h2}>Website use</Typography>
        <Typography sx={body}>
          You agree to use this website only for lawful purposes and not to attempt to disrupt its operation,
          access accounts that aren&apos;t yours, or misuse the booking system (for example, by making bookings
          you do not intend to keep).
        </Typography>

        <Typography component="h2" sx={h2}>Limitation of liability</Typography>
        <Typography sx={body}>
          To the fullest extent permitted by law, Gardenias is not liable for indirect or consequential damages
          arising from your use of this website or booking system. Nothing in these terms limits any liability
          that cannot be excluded under Ontario law, including in connection with the professional services
          provided by our regulated health practitioners.
        </Typography>

        <Typography component="h2" sx={h2}>Changes to these terms</Typography>
        <Typography sx={body}>
          We may update these terms from time to time. Continued use of the website after a change means you
          accept the updated terms.
        </Typography>

        <Typography component="h2" sx={h2}>Governing law</Typography>
        <Typography sx={body}>
          These terms are governed by the laws of the Province of Ontario and the federal laws of Canada
          applicable in Ontario.
        </Typography>

        <Typography component="h2" sx={h2}>Contact us</Typography>
        <Typography sx={body}>
          Questions about these terms? Contact us at{' '}
          <a href={`mailto:${SITE_CONFIG.contact.email}`} style={{ color: '#008d80' }}>{SITE_CONFIG.contact.email}</a>{' '}
          or {SITE_CONFIG.contact.phone}.
        </Typography>
      </Container>
    </Box>
  );
}
