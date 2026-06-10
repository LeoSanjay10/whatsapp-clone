// [SCAFFOLD] UI toggles (modals, mobile pane, search).
import { createSlice } from '@reduxjs/toolkit'

const uiSlice = createSlice({
  name: 'ui',
  initialState: { activeModal: null, search: '', mobilePane: 'list' },
  reducers: {
    openModal(state, { payload }) { state.activeModal = payload },
    closeModal(state) { state.activeModal = null },
    setSearch(state, { payload }) { state.search = payload },
    setMobilePane(state, { payload }) { state.mobilePane = payload },
  },
})
export const { openModal, closeModal, setSearch, setMobilePane } = uiSlice.actions
export default uiSlice.reducer
