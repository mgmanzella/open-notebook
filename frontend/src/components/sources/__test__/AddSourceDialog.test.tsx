import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddSourceDialog } from '../AddSourceDialog'

const mockMutateAsync = vi.fn()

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
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}))

describe('AddSourceDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMutateAsync.mockReset()
    mockMutateAsync.mockResolvedValue({})
  })

  test('upload PDF file and show processing state', async () => {
    const file = new File(['content'], 'research.pdf', { type: 'application/pdf' })
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    mockMutateAsync.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 25)),
    )

    render(<AddSourceDialog open={true} onOpenChange={onOpenChange} />)

    // Click on Upload tab
    const uploadTab = screen.getByRole('tab', { name: /upload/i })
    await user.click(uploadTab)

    const doneButton = screen.getByRole('button', { name: /done/i })
    expect(doneButton).toBeDisabled()

    // Find and upload file
    const input = screen.getByLabelText(/file/i)
    await user.upload(input, file)

    // Verify the file was attached and form is now submittable
    expect((input as HTMLInputElement).files?.[0]?.name).toBe('research.pdf')
    await waitFor(() => expect(doneButton).toBeEnabled())

    // Submit the form
    await user.click(doneButton)

    await waitFor(() =>
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'upload',
          file,
        }),
      ),
    )

    // Check for processing screen while mutation is in-flight
    expect(await screen.findByText(/processing source/i)).toBeInTheDocument()
    expect(screen.getByText(/submitting source for processing/i)).toBeInTheDocument()

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  test('prevent submission of text source without title', async () => {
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
