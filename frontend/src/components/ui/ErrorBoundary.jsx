import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Component } from 'react'
import { t } from '../../lang/bn.js'
import Button from './Button.jsx'

/**
 * React Error Boundary to catch render crashes and prevent blank screens.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught an error:', error, errorInfo)
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div role="alert" className="mx-auto my-8 max-w-lg rounded-2xl border border-danger/30 bg-surface-2 p-6 text-center shadow-lg">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-lg font-bold text-fg">
            {t('errors.generic')}
          </h2>
          <p className="mt-2 text-sm text-fg-muted">
            {this.props.message || 'একটি অপ্রত্যাশিত সমস্যা দেখা দিয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="secondary" size="sm" icon={RotateCcw} onClick={this.handleReset}>
              {t('common.retry')}
            </Button>
            <Button variant="primary" size="sm" onClick={() => window.location.reload()}>
              রিলোড দিন
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
