package expo.modules.phonepicker

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.ContactsContract.CommonDataKinds.Phone
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.Serializable

private class PickPhoneInput : Serializable

// Picking one phone row, not a whole contact, grants temporary read access to just that row,
// so the app needs no READ_CONTACTS permission.
private class PickPhoneContract : AppContextActivityResultContract<PickPhoneInput, Uri?> {
  override fun createIntent(context: Context, input: PickPhoneInput): Intent =
    Intent(Intent.ACTION_PICK, Phone.CONTENT_URI)

  override fun parseResult(input: PickPhoneInput, resultCode: Int, intent: Intent?): Uri? =
    if (resultCode == Activity.RESULT_OK) intent?.data else null
}

class PhonePickerModule : Module() {
  private lateinit var picker: AppContextActivityResultLauncher<PickPhoneInput, Uri?>

  override fun definition() = ModuleDefinition {
    Name("PhonePicker")

    // Resolves to the number as stored in the contact, or null when the user cancels.
    AsyncFunction("pickPhoneNumber") Coroutine { ->
      val uri = picker.launch(PickPhoneInput()) ?: return@Coroutine null
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      context.contentResolver.query(uri, arrayOf(Phone.NUMBER), null, null, null)?.use { cursor ->
        if (cursor.moveToFirst()) cursor.getString(0) else null
      }
    }

    RegisterActivityContracts {
      picker = registerForActivityResult(PickPhoneContract())
    }
  }
}
