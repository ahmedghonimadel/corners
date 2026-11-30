import { Route, Routes } from 'react-router'
import { AbandonedCartDetail } from '../sales/carts/AbandonedCartDetail'
import { AbandonedCartsList } from '../sales/carts/AbandonedCartsList'

export default function AbandonedCartsPage() {
  return (
    <Routes>
      <Route index element={<AbandonedCartsList />} />
      <Route path=":id" element={<AbandonedCartDetail />} />
    </Routes>
  )
}
