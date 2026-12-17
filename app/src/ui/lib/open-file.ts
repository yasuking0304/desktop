import { shell } from '../../lib/app-shell'
import { Dispatcher } from '../dispatcher'
import { t } from 'i18next'
import { getDefaultFileAction } from './default-file-action'

/**
 * Opens a repository file with its default program, or reveals it when default
 * opening is restricted.
 */
export async function openFile(
  fullPath: string,
  dispatcher: Dispatcher
): Promise<void> {
  if (getDefaultFileAction(fullPath) === 'reveal') {
    await shell.showItemInFolder(fullPath)
    return
  }

  const errorMessage = await shell.openPath(fullPath)

  if (errorMessage !== '') {
    const error = {
      name: 'no-external-program',
      message: t(
        'open-file.unable-to-open-file',
        `Unable to open file {{0}} in an external program.
         Please check you have a program associated with this file extension`,
        { 0: fullPath }
      ),
    }
    await dispatcher.postError(error)
  }
}
