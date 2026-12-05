import * as React from 'react'
import { Account } from '../../models/account'
import { Dialog, DialogContent, DialogFooter } from '../dialog'
import { OkCancelButtonGroup } from '../dialog/ok-cancel-button-group'
import { Checkbox, CheckboxValue } from '../lib/checkbox'
import { t } from 'i18next'

interface IConfirmAccountSignOutProps {
  readonly account: Account
  readonly repositoryCount: number
  readonly onComplete: (clearAssignments: boolean | undefined) => void
  readonly onDismissed: () => void
}

interface IConfirmAccountSignOutState {
  readonly clearAssignments: boolean
}

/** Confirms sign-out and whether repository assignments should be cleared. */
export class ConfirmAccountSignOut extends React.Component<
  IConfirmAccountSignOutProps,
  IConfirmAccountSignOutState
> {
  public constructor(props: IConfirmAccountSignOutProps) {
    super(props)
    this.state = { clearAssignments: false }
  }

  private onChange = (event: React.FormEvent<HTMLInputElement>) => {
    this.setState({ clearAssignments: event.currentTarget.checked })
  }

  private onSubmit = () => {
    this.props.onComplete(this.state.clearAssignments)
    this.props.onDismissed()
  }

  private onDismissed = () => {
    this.props.onComplete(undefined)
    this.props.onDismissed()
  }

  public render() {
    const { account, repositoryCount } = this.props
    return (
      <Dialog
        id="confirm-account-sign-out"
        title={t('confirm-account-sign-out.title', 'Sign out of @{{0}}?', {
          0: account.login,
        })}
        onSubmit={this.onSubmit}
        onDismissed={this.onDismissed}
      >
        <DialogContent>
          <p>
            {repositoryCount === 1
              ? t(
                  'confirm-account-sign-out.repository-count-singular',
                  '1 repository is assigned to @{{0}} on @{{1}}. ',
                  { 0: account.login, 1: account.friendlyEndpoint }
                )
              : t(
                  'confirm-account-sign-out.repository-count-plural',
                  '{{2}} repositories are assigned to @{{0}} on @{{1}}. ',
                  {
                    0: account.login,
                    1: account.friendlyEndpoint,
                    2: repositoryCount,
                  }
                )}
          </p>
          <p>
            {t(
              'confirm-account-sign-out.description',
              `Keep these assignments to use this account when you sign in again,
               or clear them to choose an account the next time you use these repositories.`
            )}
          </p>
          <Checkbox
            label={t(
              'confirm-account-sign-out.clear-assignments',
              'Clear repository account assignments'
            )}
            value={
              this.state.clearAssignments ? CheckboxValue.On : CheckboxValue.Off
            }
            onChange={this.onChange}
          />
        </DialogContent>
        <DialogFooter>
          <OkCancelButtonGroup
            okButtonText={
              __DARWIN__
                ? t('common.sign-out-darwin', 'Sign Out')
                : t('common.sign-out', 'Sign out')
            }
          />
        </DialogFooter>
      </Dialog>
    )
  }
}
