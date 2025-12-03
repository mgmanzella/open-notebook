import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddSourceDialog } from '../AddSourceDialog'

// Mock the hooks
vi.mock('@/lib/hooks/use-notebooks', () => ({
  useNotebooks: () => ({
    data: [],
    isLoading: false,
  }),
}))

vi.mock('@/lib/hooks/use-transformations', () => ({
  useTransformations: () => ({
    data: [],
    isLoading: false,
  }),
}))

vi.mock('@/lib/hooks/use-settings', () => ({
  useSettings: () => ({
    data: {
      default_embedding_option: 'never',
    },
  }),
}))

vi.mock('@/lib/hooks/use-sources', () => ({
  useCreateSource: () => ({
    mutateAsync: vi.fn().mockResolvedValue({}),
    isPending: false,
  }),
}))

describe('AddSourceDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('uploads PDF file and shows processing state', async () => {
    const file = new File(['content'], 'research.pdf', { type: 'application/pdf' })
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(<AddSourceDialog open={true} onOpenChange={onOpenChange} />)

    // Click on Upload tab
    const uploadTab = screen.getByRole('tab', { name: /upload/i })
    await user.click(uploadTab)

    // Find and upload file
    const input = screen.getByLabelText(/file/i)
    await user.upload(input, file)

    // Verify the file was uploaded
    await waitFor(() => {
      expect(input).toBeInTheDocument()
    })

    // Submit the form
    const doneButton = screen.getByRole('button', { name: /done/i })
    await user.click(doneButton)

    // Check for processing state
    await waitFor(() => {
      expect(screen.getByText(/processing/i)).toBeInTheDocument()
    })
  })

  test('prevents submission of text source without title', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(<AddSourceDialog open={true} onOpenChange={onOpenChange} />)

    // Click on Text tab
    const textTab = screen.getByRole('tab', { name: /text/i })
    await user.click(textTab)

    // Enter content but no title
    const contentInput = screen.getByLabelText(/text content/i)
    await user.type(contentInput, 'Some test content')

    // Button should be disabled without title
    const doneButton = screen.getByRole('button', { name: /done/i })
    expect(doneButton).toBeDisabled()
  })
})
