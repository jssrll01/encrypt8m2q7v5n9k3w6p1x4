import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="eb">
        <div className="eb-card">
          <h2>Something broke</h2>
          <p>Your code never left this device. Reload to start again.</p>
          <button type="button" onClick={() => window.location.reload()}>Reload</button>
        </div>
      </div>
    )
  }
}
