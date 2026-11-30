import '#srl-target-entry'
import pdfPageRules from '#srl-target-entry?srl-page-rules'
import * as Awesomizr from '@simple-reporting/core/pdf/Awesomizr.js'
import PDFNotes from '@simple-reporting/core/pdf/PDFNotes'
import PDFNestedContainers from '@simple-reporting/core/pdf/PDFNestedContainers'
import PDFSetPageNumbers from '@simple-reporting/core/pdf/PDFSetPageNumbers'
import PDFPageReferenceColors from '@simple-reporting/core/pdf/PDFPageReferenceColors'
import PDFImageFloats from '@simple-reporting/core/pdf/PDFImageFloats'

document.addEventListener('DOMContentLoaded', () => {
  const noteClass = '.srl-category-notes_group, .srl-category-notes_holding'
  if (document.querySelector(noteClass)) new PDFNotes({ noteClass })
  new PDFNestedContainers({ selector: '.srl-nested-container' })
  new PDFSetPageNumbers({
    tocItemClass: '.srl-pdf-toc__item:not(.srl-pdf-toc__item--blank)',
    tocItemPageNumberClass: '.srl-pdf-toc__page-number',
  })
})

window.addEventListener('load', () => {
  PDFImageFloats(() => {
    new PDFNestedContainers({ selector: '.srl-nested-container' })
  })
  PDFPageReferenceColors(pdfPageRules)
})
void Awesomizr
