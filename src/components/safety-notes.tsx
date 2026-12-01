import { SecurityWarningIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const QUESTIONS = [
  [
    "Apa itu Nusuk Challenge?",
    "Kuis pengetahuan Islam di aplikasi Nusuk, seputar Al-Qur’an, sirah Nabi, Makkah, dan Madinah. Hadiah yang diumumkan adalah umrah untuk pemenang dan satu pendamping.",
  ],
  [
    "Apa itu key?",
    "Peserta disebut mendapat satu key setiap hari, dan bisa mendapat tambahan lewat berbagi key.",
  ],
  [
    "Apakah jawaban benar pasti menang?",
    "Tidak. Pemenang diundi. Cek ketentuan di aplikasi Nusuk.",
  ],
] as const

export function SafetyNotes() {
  return (
    <>
      <Alert variant="destructive">
        <HugeiconsIcon icon={SecurityWarningIcon} aria-hidden="true" />
        <AlertTitle>Waspada penipuan</AlertTitle>
        <AlertDescription>
          Ikut tantangan ini tidak dipungut biaya. Jangan berikan kode OTP atau kata sandi
          kepada siapa pun.
        </AlertDescription>
      </Alert>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2 className="text-lg leading-[1.3] font-bold">Pertanyaan umum</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible>
            {QUESTIONS.map(([question, answer]) => (
              <AccordionItem key={question} value={question}>
                <AccordionTrigger className="min-h-11 text-base">
                  {question}
                </AccordionTrigger>
                <AccordionContent>{answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </>
  )
}
