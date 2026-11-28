import { useEffect, useRef } from 'react'
import { Box } from '@mui/material'
import Quill from 'quill'
import 'quill/dist/quill.snow.css'
import 'src/pages/lms/shared/quill-custom.css'

interface RichTextEditorProps {
  value: string
  disabled?: boolean
  placeholder?: string
  onChange: (value: string) => void
}

const quillModules = {
  toolbar: [
    [{ header: [2, 3, false] }],
    ['bold', 'italic', 'underline'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['clean']
  ]
}

const quillFormats = ['header', 'bold', 'italic', 'underline', 'list']

const RichTextEditor = ({
  value,
  disabled = false,
  placeholder,
  onChange
}: RichTextEditorProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const quillRef = useRef<Quill | null>(null)
  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!containerRef.current || quillRef.current) return

    const container = containerRef.current
    const host = document.createElement('div')
    container.appendChild(host)

    const quill = new Quill(host, {
      theme: 'snow',
      modules: quillModules,
      formats: quillFormats,
      placeholder
    })

    quill.root.innerHTML = value || ''
    quill.enable(!disabled)
    quill.on('text-change', () => {
      onChangeRef.current(quill.root.innerHTML)
    })
    quillRef.current = quill

    return () => {
      quillRef.current = null
      // Quill pone la barra de herramientas junto al host: hay que quitar ambos
      container.replaceChildren()
    }
    // Se crea Quill una sola vez; 'value' y 'disabled' los sincronizan los
    // efectos siguientes (recrearlo aquí perdería el cursor y el historial)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    quillRef.current?.enable(!disabled)
  }, [disabled])

  useEffect(() => {
    const quill = quillRef.current
    if (!quill) return

    const nextValue = value || ''
    if (quill.root.innerHTML !== nextValue) {
      const selection = quill.getSelection()
      quill.root.innerHTML = nextValue
      if (selection) {
        quill.setSelection(selection)
      }
    }
  }, [value])

  return (
    <Box
      ref={containerRef}
      className='quill-editor-shell'
      sx={{
        '& .ql-editor': {
          minHeight: 140
        }
      }}
    />
  )
}

export default RichTextEditor
