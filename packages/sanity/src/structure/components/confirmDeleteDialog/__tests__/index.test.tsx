import {render, screen, waitFor} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useDocumentVersions} from 'sanity'
import {type Mock, beforeEach, describe, expect, it, vi} from 'vitest'

import {createTestProvider} from '../../../../../test/testUtils/TestProvider'
import {structureUsEnglishLocaleBundle} from '../../../i18n'
import {ConfirmDeleteDialog} from '../ConfirmDeleteDialog'
import {useReferringDocuments} from '../useReferringDocuments'

vi.mock('../useReferringDocuments', () => ({
  useReferringDocuments: vi.fn(),
}))

vi.mock('../../DocTitle', () => ({
  DocTitle: () => <span data-testid="doc-title">Test Document</span>,
}))

vi.mock('../ConfirmDeleteDialogBody', () => ({
  ConfirmDeleteDialogBody: () => <div data-testid="confirm-delete-dialog-body">Body</div>,
}))

vi.mock('sanity', async () => {
  const sanity = await vi.importActual('sanity')
  return {
    ...sanity,
    useDocumentVersions: vi.fn(),
    getPublishedId: (id: string) => id.replace(/^drafts\./, ''),
  }
})

const mockUseReferringDocuments = useReferringDocuments as Mock<typeof useReferringDocuments>
const mockUseDocumentVersions = useDocumentVersions as Mock<typeof useDocumentVersions>

const defaultProps = {
  id: 'test-document',
  type: 'testType',
  action: 'delete' as const,
  onCancel: vi.fn(),
  onConfirm: vi.fn(),
}

const renderTest = async (props = {}) => {
  const wrapper = await createTestProvider({resources: [structureUsEnglishLocaleBundle]})
  return render(<ConfirmDeleteDialog {...defaultProps} {...props} />, {wrapper})
}

const LOADED_REFERENCES = {
  internalReferences: {totalCount: 0, references: []},
  crossDatasetReferences: {totalCount: 0, references: []},
  isLoading: false,
  totalCount: 0,
  projectIds: [],
  datasetNames: [],
  hasUnknownDatasetNames: false,
}

const LOADING_REFERENCES = {
  internalReferences: undefined,
  crossDatasetReferences: undefined,
  isLoading: true,
  totalCount: 0,
  projectIds: [],
  datasetNames: [],
  hasUnknownDatasetNames: false,
}

describe('ConfirmDeleteDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows loading indicator when references are still loading', async () => {
    mockUseReferringDocuments.mockReturnValue(LOADING_REFERENCES)
    mockUseDocumentVersions.mockReturnValue({
      data: [],
      loading: false,
      error: null,
    })

    await renderTest()

    expect(screen.getByTestId('loading-block')).toBeInTheDocument()
    expect(screen.queryByTestId('confirm-button')).toBeNull()
  })

  it('shows loading indicator when versions are still loading even if references are loaded', async () => {
    mockUseReferringDocuments.mockReturnValue(LOADED_REFERENCES)
    mockUseDocumentVersions.mockReturnValue({
      data: [],
      loading: true,
      error: null,
    })

    await renderTest()

    expect(screen.getByTestId('loading-block')).toBeInTheDocument()
    expect(screen.queryByTestId('confirm-button')).toBeNull()
  })

  it('shows confirm button only when both references and versions are loaded', async () => {
    mockUseReferringDocuments.mockReturnValue(LOADED_REFERENCES)
    mockUseDocumentVersions.mockReturnValue({
      data: [],
      loading: false,
      error: null,
    })

    await renderTest()

    await waitFor(() => {
      expect(screen.queryByTestId('loading-block')).toBeNull()
      expect(screen.getByTestId('confirm-button')).toBeInTheDocument()
    })
  })

  it('passes empty array to onConfirm when versions is an empty array', async () => {
    const user = userEvent.setup()
    mockUseReferringDocuments.mockReturnValue(LOADED_REFERENCES)
    mockUseDocumentVersions.mockReturnValue({
      data: [],
      loading: false,
      error: null,
    })

    const onConfirm = vi.fn()
    await renderTest({onConfirm})

    await waitFor(() => {
      expect(screen.getByTestId('confirm-button')).toBeInTheDocument()
    })

    await user.click(screen.getByTestId('confirm-button'))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith([])
  })

  it('passes version list to onConfirm when versions are loaded', async () => {
    const user = userEvent.setup()
    mockUseReferringDocuments.mockReturnValue(LOADED_REFERENCES)
    mockUseDocumentVersions.mockReturnValue({
      data: ['versions.r1.test-document', 'versions.r2.test-document'],
      loading: false,
      error: null,
    })

    const onConfirm = vi.fn()
    await renderTest({onConfirm})

    await waitFor(() => {
      expect(screen.getByTestId('confirm-button')).toBeInTheDocument()
    })

    await user.click(screen.getByTestId('confirm-button'))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith([
      'versions.r1.test-document',
      'versions.r2.test-document',
    ])
  })

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup()
    mockUseReferringDocuments.mockReturnValue(LOADED_REFERENCES)
    mockUseDocumentVersions.mockReturnValue({
      data: [],
      loading: false,
      error: null,
    })

    const onCancel = vi.fn()
    await renderTest({onCancel})

    await waitFor(() => {
      expect(screen.getByTestId('cancel-button')).toBeInTheDocument()
    })

    await user.click(screen.getByTestId('cancel-button'))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('passes empty array to onConfirm when documentVersions is undefined', async () => {
    const user = userEvent.setup()
    mockUseReferringDocuments.mockReturnValue(LOADED_REFERENCES)
    // Simulate edge case where data is undefined (e.g. error state but loading is false)
    mockUseDocumentVersions.mockReturnValue({
      data: undefined as unknown as string[],
      loading: false,
      error: null,
    })

    const onConfirm = vi.fn()
    await renderTest({onConfirm})

    await waitFor(() => {
      expect(screen.getByTestId('confirm-button')).toBeInTheDocument()
    })

    await user.click(screen.getByTestId('confirm-button'))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith([])
  })
})
