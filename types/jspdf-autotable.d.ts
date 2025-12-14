declare module 'jspdf-autotable' {
  import { jsPDF } from 'jspdf'

  interface ColumnStyles {
    [key: string]: {
      cellWidth?: number | 'auto' | 'wrap'
      halign?: 'left' | 'center' | 'right'
      valign?: 'top' | 'middle' | 'bottom'
    }
  }

  interface AutoTableOptions {
    startY?: number
    head?: any[][]
    body?: any[][]
    theme?: 'striped' | 'grid' | 'plain'
    styles?: {
      fontSize?: number
      cellPadding?: number
      overflow?: 'linebreak' | 'ellipsize' | 'visible' | 'hidden'
      cellWidth?: number | 'auto' | 'wrap'
      halign?: 'left' | 'center' | 'right'
      valign?: 'top' | 'middle' | 'bottom'
      lineColor?: number[]
      lineWidth?: number
    }
    headStyles?: {
      fillColor?: number[]
      textColor?: number | number[]
      fontStyle?: 'normal' | 'bold' | 'italic'
      fontSize?: number
    }
    alternateRowStyles?: {
      fillColor?: number[]
    }
    columnStyles?: ColumnStyles
    margin?: { left?: number; right?: number; top?: number; bottom?: number }
  }

  export default function autoTable(doc: jsPDF, options: AutoTableOptions): void

  export interface jsPDFWithAutoTable extends jsPDF {
    lastAutoTable: {
      finalY: number
    }
  }
}
