import { Route, Routes } from 'react-router'
import { LeadCreateForm } from '../sales/leads/LeadCreateForm'
import { LeadDetail } from '../sales/leads/LeadDetail'
import { LeadsPipeline } from '../sales/leads/LeadsPipeline'

export default function LeadsPage() {
  return (
    <Routes>
      <Route index element={<LeadsPipeline />} />
      <Route path="new" element={<LeadCreateForm />} />
      <Route path=":id" element={<LeadDetail />} />
    </Routes>
  )
}
