import * as React from 'react'
import { DialogContent } from '../dialog'
import { RefNameTextBox } from '../lib/ref-name-text-box'
import { Ref } from '../lib/ref'
import { LinkButton } from '../lib/link-button'
import {
  Account,
  getAccountKey,
  getFriendlyEndpoint,
  isSameAccount,
} from '../../models/account'
import {
  CommitIdentityMode,
  getManagedCommitEmailError,
  getManagedCommitNameError,
  ICommitIdentityEdit,
  IManagedCommitIdentity,
} from '../../lib/managed-commit-identity'
import classNames from 'classnames'
import { Button } from '../lib/button'
import { TooltippedContent } from '../lib/tooltipped-content'
import { Octicon } from '../octicons'
import * as octicons from '../octicons/octicons.generated'
import { InputError } from '../lib/input-description/input-error'
import { Caption } from '../lib/input-description/input-caption'
import { RadioGroup } from '../lib/radio-group'
import { TextBox } from '../lib/text-box'
import { GitConfigUserForm } from '../lib/git-config-user-form'
import { t } from 'i18next'
import { TabBar } from '../tab-bar'
import { Checkbox, CheckboxValue } from '../lib/checkbox'
import { Select } from '../lib/select'
import {
  shellFriendlyNames,
  SupportedHooksEnvShell,
} from '../../lib/hooks/config'
import { Dispatcher } from '../dispatcher'
import { formatDate } from '../../lib/format-date'

interface IGitProps {
  readonly dispatcher: Dispatcher
  readonly commitIdentityMode: CommitIdentityMode
  readonly manageExternalApplications: boolean
  readonly onManageExternalApplicationsChanged: (enabled: boolean) => void
  readonly managedIdentities: ReadonlyArray<IManagedCommitIdentity>
  readonly onCommitIdentityModeChanged: (mode: CommitIdentityMode) => void
  readonly onManagedIdentityChanged: (edit: ICommitIdentityEdit) => void
  readonly name: string
  readonly email: string
  readonly defaultBranch: string
  readonly coreLongpaths: boolean
  readonly coreQuotepath: boolean
  readonly isLoadingGitConfig: boolean

  readonly accounts: ReadonlyArray<Account>

  readonly onNameChanged: (name: string) => void
  readonly onEmailChanged: (email: string) => void
  readonly onDefaultBranchChanged: (defaultBranch: string) => void
  readonly onCoreLongpathsChanged: (coreLongpaths: boolean) => void
  readonly onCoreQuotepathChanged: (coreQuotepath: boolean) => void

  readonly onEditGlobalGitConfig: () => void

  readonly selectedTabIndex?: number
  readonly onSelectedTabIndexChanged: (index: number) => void

  readonly onEnableGitHookEnvChanged: (enableGitHookEnv: boolean) => void
  readonly onCacheGitHookEnvChanged: (cacheGitHookEnv: boolean) => void
  readonly onSelectedShellChanged: (selectedShell: string) => void
  readonly onCopilotResetDateChanged: (copilotResetDate: string) => void
  readonly onCopilotLicenseTypeChanged: (copilotLicenseType: string) => void

  readonly enableGitHookEnv: boolean
  readonly cacheGitHookEnv: boolean
  readonly selectedShell: string
  readonly copilotResetDate: string
  readonly copilotLicenseType: string
}

const windowsShells: ReadonlyArray<SupportedHooksEnvShell> = [
  'git-bash',
  'pwsh',
  'powershell',
  'cmd',
]

interface IGitState {
  /** The account key of the single identity row being edited, if any. */
  readonly expandedIdentityKey: string | null
  readonly isGitIdentityExpanded: boolean
}

export class Git extends React.Component<IGitProps, IGitState> {
  public constructor(props: IGitProps) {
    super(props)
    this.state = { expandedIdentityKey: null, isGitIdentityExpanded: false }
  }

  private get selectedTabIndex() {
    return this.props.selectedTabIndex ?? 0
  }

  private onTabClicked = (index: number) => {
    this.props.onSelectedTabIndexChanged?.(index)
    if (index === 3) {
      this.props.dispatcher.getCopilotInformation().then(result => {
        this.props.onCopilotResetDateChanged(
          result ? result.copilotResetDate : ''
        )
        this.props.onCopilotLicenseTypeChanged(
          result ? result.copilotLicenseType : ''
        )
      })
    }
  }

  private onEnableGitHookEnvChanged = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    this.props.onEnableGitHookEnvChanged(event.currentTarget.checked)
  }

  private onCacheGitHookEnvChanged = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    this.props.onCacheGitHookEnvChanged(event.currentTarget.checked)
  }

  private onSelectedShellChanged = (
    event: React.FormEvent<HTMLSelectElement>
  ) => {
    this.props.onSelectedShellChanged(event.currentTarget.value)
  }

  private renderHooksSettings() {
    return (
      <>
        <Checkbox
          label={t(
            'git.load-git-hook-env-from-shell',
            'Load Git hook environment variables from shell'
          )}
          ariaDescribedBy="git-hooks-env-description"
          value={
            this.props.enableGitHookEnv ? CheckboxValue.On : CheckboxValue.Off
          }
          onChange={this.onEnableGitHookEnvChanged}
        />
        <p id="git-hooks-env-description" className="settings-description">
          {t(
            'git.when-enabled-attempt-to-load-env-variables',
            `When enabled, GitHub Desktop will attempt to load environment
             variables from your shell when executing Git hooks. This is useful
             if your Git hooks depend on environment variables set in your
             shell configuration files, a common practive for version managers
             such as nvm, rbenv, asdf, etc.`
          )}
        </p>

        {this.props.enableGitHookEnv && __WIN32__ && (
          <>
            <Select
              className="git-hook-shell-select"
              label={t(
                'git.shell-to-use-when-loading-env',
                'Shell to use when loading environment'
              )}
              value={this.props.selectedShell}
              onChange={this.onSelectedShellChanged}
            >
              {windowsShells
                .map(s => ({ key: s, title: shellFriendlyNames[s] }))
                .map(s => (
                  <option key={s.key} value={s.key}>
                    {s.title}
                  </option>
                ))}
            </Select>
          </>
        )}

        {this.props.enableGitHookEnv && (
          <>
            <Checkbox
              label={t(
                'git.cache-git-hook-env-variables',
                'Cache Git hook environment variables'
              )}
              ariaDescribedBy="git-hooks-cache-description"
              onChange={this.onCacheGitHookEnvChanged}
              value={
                this.props.cacheGitHookEnv
                  ? CheckboxValue.On
                  : CheckboxValue.Off
              }
            />

            <div
              id="git-hooks-cache-description"
              className="settings-description"
            >
              {t(
                'git.cache-hook-env-description',
                `Cache hook environment variables to improve performance. Disable
              if your hooks rely on frequently changing environment variables.`
              )}
            </div>
          </>
        )}
      </>
    )
  }

  public render() {
    return (
      <DialogContent className="git-preferences">
        <TabBar
          selectedIndex={this.selectedTabIndex}
          onTabClicked={this.onTabClicked}
        >
          <span>{t('git.author', 'Author')}</span>
          <span>{t('git.default-branch', 'Default branch')}</span>
          <span>{t('git.hooks', 'Hooks')}</span>
          <span>{t('git.other-settings', 'Other Settings')}</span>
        </TabBar>
        <div className="git-preferences-content">{this.renderCurrentTab()}</div>
      </DialogContent>
    )
  }

  private renderCurrentTab() {
    if (this.selectedTabIndex === 0) {
      return this.renderGitConfigAuthorInfo()
    } else if (this.selectedTabIndex === 1) {
      return this.renderDefaultBranchSetting()
    } else if (this.selectedTabIndex === 2) {
      return this.renderHooksSettings()
    } else if (this.selectedTabIndex === 3) {
      return this.renderOtherSetting()
    }

    return null
  }

  private renderGitConfigAuthorInfo() {
    return (
      <>
        <h2 id="commit-identity-management">
          {t('git.commit-identity-management', 'Commit name and email')}
        </h2>
        <RadioGroup<CommitIdentityMode>
          ariaLabelledBy="commit-identity-management"
          className="commit-identity-mode"
          selectedKey={this.props.commitIdentityMode}
          radioButtonKeys={['git', 'desktop']}
          onSelectionChanged={this.props.onCommitIdentityModeChanged}
          renderRadioButtonLabelContents={this.renderIdentityModeLabel}
          renderRadioButtonDescription={this.renderIdentityModeDescription}
        />
        {this.props.commitIdentityMode === 'desktop'
          ? this.renderManagedIdentities()
          : this.renderGitIdentity()}
      </>
    )
  }

  private renderIdentityModeLabel = (mode: CommitIdentityMode) =>
    mode === 'git'
      ? t('git.use-git-configuration', 'Use Git configuration')
      : t(
          'git.use-separate-identity',
          'Use a separate identity for each account'
        )

  private renderIdentityModeDescription = (mode: CommitIdentityMode) =>
    mode === 'git'
      ? t(
          'git.commit-identity-git-description',
          `Commits use your Git name and email, including any repository-specific settings.
           Changes here update your global Git config, which other apps also use.`
        )
      : t(
          'git.commit-identity-desktop-description',
          `Commits use the identity configured for the repository's assigned account.
           Unassigned repositories keep using Git configuration.`
        )

  private onManageExternalApplicationsChanged = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    this.props.onManageExternalApplicationsChanged(event.currentTarget.checked)
  }

  private renderManagedIdentities() {
    return (
      <>
        <Checkbox
          label={t(
            'git.manage-external-applications',
            'Manage authorship for external applications'
          )}
          value={
            this.props.manageExternalApplications
              ? CheckboxValue.On
              : CheckboxValue.Off
          }
          onChange={this.onManageExternalApplicationsChanged}
          ariaDescribedBy="external-authorship-description"
        />
        <p
          id="external-authorship-description"
          className="settings-description"
        >
          {t(
            'git.external-authorship-description',
            `Use these identities as Git defaults for repositories tracked by
             GitHub Desktop, including linked worktrees. Repository-specific Git
             settings still take precedence. When off, only GitHub Desktop uses
             these identities.`
          )}
        </p>
        {this.props.managedIdentities.length === 0 ? (
          <p>
            {t(
              'git.no-managed-identities',
              'Sign in to an account to configure its commit identity.'
            )}
          </p>
        ) : (
          <ul
            className="managed-identity-list"
            aria-labelledby="commit-identity-management"
          >
            {this.props.managedIdentities.map((identity, index) => {
              const key = getAccountKey(identity)
              return (
                <ManagedIdentityRow
                  key={key}
                  id={`managed-identity-${index}`}
                  identity={identity}
                  signedOut={
                    !this.props.accounts.some(a => isSameAccount(a, identity))
                  }
                  expanded={this.state.expandedIdentityKey === key}
                  onToggleExpanded={this.onToggleIdentityExpanded}
                  onChanged={this.props.onManagedIdentityChanged}
                />
              )
            })}
          </ul>
        )}
      </>
    )
  }

  private onToggleIdentityExpanded = (identity: IManagedCommitIdentity) => {
    const key = getAccountKey(identity)
    this.setState(state => ({
      expandedIdentityKey: state.expandedIdentityKey === key ? null : key,
    }))
  }

  private renderGitIdentity() {
    const expanded = this.state.isGitIdentityExpanded
    return (
      <div className="managed-identity-list">
        <div className={classNames('managed-identity', { expanded })}>
          <div className="managed-identity-summary">
            <div className="managed-identity-details">
              {this.props.isLoadingGitConfig ? (
                <div className="managed-identity-primary">
                  {t(
                    'git.loading-git-configuration',
                    'Loading Git configuration...'
                  )}
                </div>
              ) : (
                <IdentityNameAndEmail
                  name={this.props.name}
                  email={this.props.email}
                />
              )}
              <div
                className="managed-identity-account"
                id="git-identity-description"
              >
                {t('git.global-git-configuration', 'Global Git configuration')}
              </div>
            </div>
            <Button
              size="small"
              onClick={this.onToggleGitIdentityExpanded}
              disabled={this.props.isLoadingGitConfig}
              ariaExpanded={expanded}
              ariaControls={expanded ? 'git-identity-editor' : undefined}
              ariaLabel={
                expanded
                  ? t(
                      'git.done-editing-global-git-identity',
                      'Done editing global Git identity'
                    )
                  : t(
                      'git.edit-global-git-identity',
                      'Edit global Git identity'
                    )
              }
            >
              {expanded ? t('common.done', 'Done') : t('common.edit', 'Edit')}
            </Button>
          </div>
          {expanded && (
            <div
              id="git-identity-editor"
              className="managed-identity-editor"
              role="group"
              aria-labelledby="git-identity-description"
            >
              <GitConfigUserForm
                email={this.props.email}
                name={this.props.name}
                isLoadingGitConfig={this.props.isLoadingGitConfig}
                accounts={this.props.accounts}
                onEmailChanged={this.props.onEmailChanged}
                onNameChanged={this.props.onNameChanged}
              />
              {this.renderEditGlobalGitConfigInfo()}
            </div>
          )}
        </div>
      </div>
    )
  }

  private onToggleGitIdentityExpanded = () => {
    this.setState(state => ({
      isGitIdentityExpanded: !state.isGitIdentityExpanded,
    }))
  }

  private renderDefaultBranchSetting() {
    return (
      <div className="default-branch-component">
        <h2 id="default-branch-heading">
          {t(
            'git.default-branch-name-for-new-repositories',
            'Default branch name for new repositories'
          )}
        </h2>

        <RefNameTextBox
          initialValue={this.props.defaultBranch}
          onValueChange={this.props.onDefaultBranchChanged}
          ariaLabelledBy={'default-branch-heading'}
          ariaDescribedBy="default-branch-description"
          warningMessageVerb="saved"
        />

        <p id="default-branch-description" className="settings-description">
          {t(
            'git.gitHub-default-branch-description-1',
            "GitHub's default branch name is "
          )}
          <Ref>main</Ref>
          {t('git.gitHub-default-branch-description-2', '. ')}
          {t(
            'git.gitHub-default-branch-description-3',
            `You may want to
             change it due to different workflows, or because your integrations
             still require the historical default branch name of `
          )}
          <Ref>master</Ref>
          {t('git.gitHub-default-branch-description-4', '.')}
        </p>
        {this.renderEditGlobalGitConfigInfo()}
      </div>
    )
  }

  private renderEditGlobalGitConfigInfo() {
    return (
      <p className="settings-description">
        {t('git.edit-your-global-git-config-1', 'These preferences will ')}
        <LinkButton onClick={this.props.onEditGlobalGitConfig}>
          {t(
            'git.edit-your-global-git-config-2',
            ' edit your global Git config file'
          )}
        </LinkButton>
        {t('git.edit-your-global-git-config-3', '.')}
      </p>
    )
  }

  private onCoreLongpathsChanged = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    this.props.onCoreLongpathsChanged(event.currentTarget.checked)
  }

  private onCoreQuotepathChanged = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    this.props.onCoreQuotepathChanged(event.currentTarget.checked)
  }

  private renderOtherSetting() {
    return (
      <div className="other">
        {this.renderCorePathsSetting()}
        {this.renderCopilotInfo()}
      </div>
    )
  }
  private renderCorePathsSetting() {
    return (
      <div className="git-settings-path-component">
        <h2 id="git-settings-path-heading">
          {t(
            'git.settings-related-to-the-path',
            'Settings related to the path'
          )}
        </h2>
        <div className="git-setting-path-section">
          <div role="group" aria-labelledby="git-settings-path-heading">
            {__WIN32__ ? (
              <Checkbox
                label={t(
                  'git.enable-paths-lt-260-characters',
                  'Enable paths longer than 260 characters on Windows'
                )}
                value={
                  this.props.coreLongpaths
                    ? CheckboxValue.On
                    : CheckboxValue.Off
                }
                onChange={this.onCoreLongpathsChanged}
              />
            ) : null}
            <Checkbox
              label={t(
                'git.display-escaped-non-ascii-characters',
                'Display escaped non-ASCII characters in path names\n(recommended to turn off for users in the Asian region)'
              )}
              value={
                this.props.coreQuotepath ? CheckboxValue.On : CheckboxValue.Off
              }
              onChange={this.onCoreQuotepathChanged}
            />
          </div>
        </div>
        {this.renderEditGlobalGitConfigInfo()}
      </div>
    )
  }

  private renderCopilotInfo() {
    const licenseType = `license-type-${this.props.copilotLicenseType.toLowerCase()}`
    return (
      <div className="git-copilot-info-component">
        <div className="git-copilot-info-description">
          <h2 id="git-show-copilot-heading">
            {t('git.show-copilot-information', 'Show Copilot Information')}
          </h2>
          <span className={`git-copilot-license-type ${licenseType}`}>
            {this.props.copilotLicenseType}
          </span>
        </div>
        <div className="git-copilot-generates-comments-info">
          {t(
            'git.generates-comments-using-copilot',
            `GitHub Desktop generates comments using Copilot's chat messages.
             Copilot quota will be reset on {{0}}.`,
            {
              0: formatDate(new Date(this.props.copilotResetDate), {
                time: false,
              }),
            }
          )}
        </div>
      </div>
    )
  }
}

interface IManagedIdentityRowProps {
  readonly id: string
  readonly identity: IManagedCommitIdentity
  readonly signedOut: boolean
  readonly expanded: boolean
  readonly onToggleExpanded: (identity: IManagedCommitIdentity) => void
  readonly onChanged: (edit: ICommitIdentityEdit) => void
}

function ManagedIdentityRow({
  id,
  identity,
  signedOut,
  expanded,
  onToggleExpanded,
  onChanged,
}: IManagedIdentityRowProps) {
  const { endpoint, login, name, email } = identity
  const host = getFriendlyEndpoint(endpoint)
  const nameError = getManagedCommitNameError(name)
  const emailError = getManagedCommitEmailError(email)
  const invalid = nameError !== undefined || emailError !== undefined
  const editorId = `${id}-editor`
  const accountId = `${id}-account`

  const onNameChanged = React.useCallback(
    (name: string) => onChanged({ endpoint, login, name }),
    [endpoint, login, onChanged]
  )
  const onEmailChanged = React.useCallback(
    (email: string) => onChanged({ endpoint, login, email }),
    [endpoint, login, onChanged]
  )
  const onToggle = React.useCallback(
    () => onToggleExpanded(identity),
    [identity, onToggleExpanded]
  )

  return (
    <li
      className={classNames('managed-identity', {
        expanded,
        invalid: invalid && !expanded,
      })}
    >
      <div className="managed-identity-summary">
        <div className="managed-identity-details">
          <IdentityNameAndEmail name={name} email={email} />
          <div className="managed-identity-account" id={accountId}>
            <span className="managed-identity-login">@{login}</span>
            <span className="managed-identity-host">{host}</span>
            {signedOut && (
              <span className="managed-identity-signed-out">
                {t('git.signed-out', 'Signed out')}
              </span>
            )}
          </div>
          {invalid && !expanded && (
            <div className="managed-identity-attention">
              <Octicon symbol={octicons.stop} />
              {t(
                'git.needs-a-valid-name-and-email',
                'Needs a valid name and email'
              )}
            </div>
          )}
        </div>
        <Button
          size="small"
          onClick={onToggle}
          ariaExpanded={expanded}
          ariaControls={expanded ? editorId : undefined}
          ariaLabel={`${
            expanded
              ? t('common.done-editing', 'Done editing')
              : t('common.edit', 'Edit')
          } @${login} on ${host}`}
        >
          {expanded ? t('common.done', 'Done') : t('common.edit', 'Edit')}
        </Button>
      </div>
      {expanded && (
        <div
          id={editorId}
          className="managed-identity-editor"
          role="group"
          aria-labelledby={accountId}
        >
          <ManagedIdentityField
            id={`${id}-name`}
            label={t('common.name', 'Name')}
            value={name}
            overridden={identity.nameOverridden}
            error={nameError}
            autoFocus={true}
            onValueChanged={onNameChanged}
          />
          <ManagedIdentityField
            id={`${id}-email`}
            label={t('common.email', 'Email')}
            value={email}
            overridden={identity.emailOverridden}
            error={emailError}
            autoFocus={false}
            onValueChanged={onEmailChanged}
          />
        </div>
      )}
    </li>
  )
}

function IdentityNameAndEmail({
  name,
  email,
}: Pick<IManagedCommitIdentity, 'name' | 'email'>) {
  return (
    <div className="managed-identity-primary">
      <TooltippedContent
        tagName="span"
        className={classNames('managed-identity-name', {
          missing: name.trim().length === 0,
        })}
        tooltip={name}
        onlyWhenOverflowed={true}
      >
        {name.trim().length > 0 ? name : t('git.no-name', 'No name')}
      </TooltippedContent>
      <TooltippedContent
        tagName="span"
        className={classNames('managed-identity-email', {
          missing: email.trim().length === 0,
        })}
        tooltip={email}
        onlyWhenOverflowed={true}
      >
        {email.trim().length > 0 ? email : t('git.no-email', 'No email')}
      </TooltippedContent>
    </div>
  )
}

interface IManagedIdentityFieldProps {
  readonly id: string
  readonly label: string
  readonly value: string
  readonly overridden: boolean
  readonly error: string | undefined
  readonly autoFocus: boolean
  readonly onValueChanged: (value: string) => void
}

function ManagedIdentityField({
  id,
  label,
  value,
  overridden,
  error,
  autoFocus,
  onValueChanged,
}: IManagedIdentityFieldProps) {
  const descriptionId = `${id}-description`
  return (
    <div className="managed-identity-field">
      <TextBox
        label={label}
        value={value}
        required={true}
        autoFocus={autoFocus}
        ariaDescribedBy={descriptionId}
        onValueChanged={onValueChanged}
      />
      {error !== undefined ? (
        <InputError
          id={descriptionId}
          trackedUserInput={value}
          ariaLiveMessage={error}
        >
          {error}
        </InputError>
      ) : (
        <Caption id={descriptionId}>
          {overridden
            ? t('git.custom', 'Custom')
            : t('git.from-your-profile', 'From your profile')}
        </Caption>
      )}
    </div>
  )
}
