import {render, screen} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {useDocumentVersions} from 'sanity'
import {beforeEach, describe, expect, it, type Mock, vi} from 'vitest'

import {createTestProvider} from '../../../../../test/testUtils/TestProvider'
import {structureUsEnglishLocaleBundle} from '../../../i18n'
import {ConfirmDeleteDialog} from '../ConfirmDeleteDialog'
import {type ReferringDocuments, useReferringDocuments} from '../useReferringDocuments'

vi.mock('../useReferringDocuments', () => ({
  useReferringDocuments: vi.fn(),
}))

vi.mock('../ConfirmDeleteDialogBody', () => ({
  ConfirmDeleteDialogBody: () => <div data-testid="confirm-delete-dialog-body" />,
}))

vi.mock('../../DocTitle', () => ({
  DocTitle: () => <span>Test Document</span>,
}))

vi.mock('sanity', async () => {
  const sanity = await vi.importActual('sanity')
  return {
    ...sanity,
    useDocumentVersions: vi.fn(),
  }
})

const mockUseReferringDocuments = useReferringDocuments as Mock<typeof useReferringDocuments>
const mockUseDocumentVersions = useDocumentVersions as Mock<typeof useDocumentVersions>

const loadedReferringDocuments: ReferringDocuments = {
  isLoading: false,
  totalCount: 0,
  projectIds: [],
  datasetNames: [],
  hasUnknownDatasetNames: false,
  internalReferences: {totalCount: 0, references: []},
  crossDatasetReferences: {totalCount: 0, references: []},
}

const loadedVersions = {data: [] as string[], error: null, loading: false}

describe('ConfirmDeleteDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseReferringDocuments.mockReturnValue(loadedReferringDocuments)
    mockUseDocumentVersions.mockReturnValue(loadedVersions)
  })

  const renderDialog = async (props?: Partial<React.ComponentProps<typeof ConfirmDeleteDialog>>) => {
    const wrapper = await createTestProvider({resources: [structureUsEnglishLocaleBundle]})
    return render(
      <ConfirmDeleteDialog
        id="test-doc-id"
        type="testType"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
        {...props}
      />,
      {wrapper},
    )
  }

  it('shows loading and hides confirm button when both references and versions are loading', async () => {
    mockUseReferringDocuments.mockReturnValue({...loadedReferringDocuments, isLoading: true})
    mockUseDocumentVersions.mockReturnValue({...loadedVersions, loading: true})

    await renderDialog()

    expect(await screen.findByTestId('loading-container')).toBeInTheDocument()
    expect(screen.queryByTestId('confirm-button')).not.toBeInTheDocument()
  })

  it('hides confirm button when references loaded but versions still loading', async () => {
    mockUseDocumentVersions.mockReturnValue({...loadedVersions, loading: true})

    await renderDialog()

    expect(await screen.findByTestId('loading-container')).toBeInTheDocument()
    expect(screen.queryByTestId('confirm-button')).not.toBeInTheDocument()
  })

  it('hides confirm button when versions loaded but references still loading', async () => {
    mockUseReferringDocuments.mockReturnValue({...loadedReferringDocuments, isLoading: true})

    await renderDialog()

    expect(await screen.findByTestId('loading-container')).toBeInTheDocument()
    expect(screen.queryByTestId('confirm-button')).not.toBeInTheDocument()
  })

  it('shows confirm button when both references and versions are loaded', async () => {
    await renderDialog()

    expect(await screen.findByTestId('confirm-button')).toBeInTheDocument()
    expect(screen.queryByTestId('loading-container')).not.toBeInTheDocument()
  })

  it('passes empty array to onConfirm when versions is empty', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()

    await renderDialog({onConfirm})

    await user.click(screen.getByTestId('confirm-button'))

    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onConfirm).toHaveBeenCalledWith([])
  })

  it('passes version ids to onConfirm when versions are available', async () => {
    const versions = ['versions.r1.test-doc-id', 'versions.r2.test-doc-id']
    mockUseDocumentVersions.mockReturnValue({data: versions, error: null, loading: false})
    const onConfirm = vi.fn()
    const user = userEvent.setup()

    await renderDialog({onConfirm})

    await user.click(screen.getByTestId('confirm-button'))

    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onConfirm).toHaveBeenCalledWith(versions)
  })
})
