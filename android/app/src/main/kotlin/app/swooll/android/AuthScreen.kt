package app.swooll.android

import android.icu.util.LocaleData
import android.icu.util.ULocale
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.DisplayMode
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import app.swooll.core.ApiException
import app.swooll.core.Legal
import app.swooll.core.WeightUnit
import java.text.DateFormat
import java.time.Instant
import java.time.ZoneOffset
import java.util.Date
import java.util.TimeZone

enum class AuthMode { Login, Register, Forgot, Reset }

class AuthModel(app: SwoollApp) : ScreenModel(app) {
    var mode by mutableStateOf(AuthMode.Login)
        private set
    var info by mutableStateOf<Int?>(null)
        private set

    var legal by mutableStateOf<Legal?>(null)
        private set

    init {
        quietly { legal = api.legal() }
    }

    fun show(next: AuthMode, message: Int? = null) {
        mode = next
        error = null
        info = message
    }

    fun login(login: String, password: String) = act { session.open(api.login(login.trim(), password)) }

    fun register(username: String, name: String, email: String, password: String, birthDate: String) = act {
        val system = LocaleData.getMeasurementSystem(ULocale.getDefault())
        val units = if (system == LocaleData.MeasurementSystem.US) "imperial" else "metric"
        session.open(api.register(username.trim(), name.trim(), email.trim(), password, units, birthDate))
    }

    fun sendCode(email: String) = act {
        api.requestPasswordReset(email.trim())
        show(AuthMode.Reset, R.string.auth_reset_sent)
    }

    fun reset(email: String, code: String, password: String) = act {
        api.resetPassword(email.trim(), code.trim(), password)
        show(AuthMode.Login, R.string.auth_reset_done)
    }
}

@Composable
fun AuthScreen() {
    val model = model { AuthModel(it) }
    var login by rememberSaveable { mutableStateOf("") }
    var username by rememberSaveable { mutableStateOf("") }
    var name by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var code by rememberSaveable { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var birth by rememberSaveable { mutableStateOf<Long?>(null) }
    var accepted by rememberSaveable { mutableStateOf(false) }
    val fields = model.error as? ApiException

    Surface(Modifier.fillMaxSize()) {
        Column(
            Modifier.safeDrawingPadding().imePadding().verticalScroll(rememberScrollState()).padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(Modifier.widthIn(max = 440.dp).fillMaxWidth(), Arrangement.spacedBy(12.dp)) {
                Barbell(100.0, WeightUnit.Kg, Modifier.padding(top = 32.dp).height(76.dp))
                Text(stringResource(R.string.app_name), style = MaterialTheme.typography.displaySmall)
                Text(
                    stringResource(R.string.auth_tagline),
                    Modifier.padding(bottom = 12.dp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                model.info?.let { Text(stringResource(it), color = MaterialTheme.colorScheme.tertiary) }

                when (model.mode) {
                    AuthMode.Login -> {
                        Field(login, { login = it }, R.string.auth_username_or_email, type = ContentType.Username)
                        Password(password, { password = it }, R.string.auth_password, ContentType.Password)
                    }
                    AuthMode.Register -> {
                        Field(name, { name = it }, R.string.auth_name, fields?.field("name"), ContentType.PersonFullName, KeyboardCapitalization.Words)
                        Field(username, { username = it }, R.string.auth_username, fields?.field("username"), ContentType.NewUsername)
                        Field(email, { email = it }, R.string.auth_email, fields?.field("email"), ContentType.EmailAddress, keyboard = KeyboardType.Email)
                        Password(password, { password = it }, R.string.auth_password, ContentType.NewPassword, fields?.field("password"), true)
                        BirthDate(birth, { birth = it }, fields?.field("birth_date"))
                        Terms(accepted, { accepted = it }, model.legal)
                    }
                    AuthMode.Forgot -> Field(email, { email = it }, R.string.auth_email, type = ContentType.EmailAddress, keyboard = KeyboardType.Email)
                    AuthMode.Reset -> {
                        Field(code, { code = it.filter(Char::isDigit).take(6) }, R.string.auth_code, type = ContentType.SmsOtpCode, keyboard = KeyboardType.NumberPassword)
                        Password(password, { password = it }, R.string.auth_new_password, ContentType.NewPassword, fields?.field("password"), true)
                    }
                }

                model.error?.takeIf { fields == null || fields.error.fields.isEmpty() }?.let {
                    Text(it.describe(LocalContext.current), color = MaterialTheme.colorScheme.error)
                }

                val ready = when (model.mode) {
                    AuthMode.Login -> login.isNotBlank() && password.isNotEmpty()
                    AuthMode.Register -> name.isNotBlank() && username.isNotBlank() && email.isNotBlank() && password.isNotEmpty() && birth != null && accepted
                    AuthMode.Forgot -> email.isNotBlank()
                    AuthMode.Reset -> code.length == 6 && password.isNotEmpty()
                }
                Button(
                    onClick = {
                        when (model.mode) {
                            AuthMode.Login -> model.login(login, password)
                            AuthMode.Register -> model.register(username, name, email, password, isoDate(birth!!))
                            AuthMode.Forgot -> model.sendCode(email)
                            AuthMode.Reset -> model.reset(email, code, password)
                        }
                    },
                    enabled = ready && !model.busy,
                    modifier = Modifier.fillMaxWidth().height(52.dp),
                    shape = MaterialTheme.shapes.medium,
                ) {
                    val label = when (model.mode) {
                        AuthMode.Login -> R.string.auth_login
                        AuthMode.Register -> R.string.auth_register
                        AuthMode.Forgot -> R.string.auth_send_code
                        AuthMode.Reset -> R.string.auth_reset
                    }
                    Text(stringResource(label))
                }
                if (model.mode == AuthMode.Login) {
                    TextButton(onClick = { model.show(AuthMode.Register) }) { Text(stringResource(R.string.auth_no_account)) }
                    TextButton(onClick = { model.show(AuthMode.Forgot) }) { Text(stringResource(R.string.auth_forgot)) }
                } else {
                    TextButton(onClick = { model.show(AuthMode.Login) }) { Text(stringResource(R.string.auth_have_account)) }
                }
            }
        }
    }
}

private fun isoDate(millis: Long) = Instant.ofEpochMilli(millis).atOffset(ZoneOffset.UTC).toLocalDate().toString()

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BirthDate(value: Long?, onChange: (Long) -> Unit, error: String?) {
    var open by rememberSaveable { mutableStateOf(false) }
    val shown = value?.let {
        DateFormat.getDateInstance(DateFormat.MEDIUM).apply { timeZone = TimeZone.getTimeZone("UTC") }.format(Date(it))
    }
    Column {
        OutlinedButton(onClick = { open = true }, shape = MaterialTheme.shapes.medium, modifier = Modifier.fillMaxWidth().height(52.dp)) {
            val label = stringResource(R.string.auth_birth)
            Text(if (shown == null) label else "$label: $shown")
        }
        if (error != null) Text(error, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
    }
    if (open) {
        val state = rememberDatePickerState(initialSelectedDateMillis = value, initialDisplayMode = DisplayMode.Input)
        DatePickerDialog(
            onDismissRequest = { open = false },
            confirmButton = {
                TextButton(onClick = { state.selectedDateMillis?.let(onChange); open = false }, enabled = state.selectedDateMillis != null) {
                    Text(stringResource(R.string.ok))
                }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text(stringResource(R.string.cancel)) } },
        ) { DatePicker(state, title = null) }
    }
}

@Composable
private fun Terms(accepted: Boolean, onChange: (Boolean) -> Unit, legal: Legal?) {
    val links = LocalUriHandler.current
    Row(
        Modifier.fillMaxWidth().toggleable(accepted, role = Role.Checkbox, onValueChange = onChange),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Checkbox(accepted, null, Modifier.padding(12.dp))
        Text(stringResource(R.string.auth_terms))
    }
    Row {
        legal?.termsUrl?.let { url -> TextButton(onClick = { links.openUri(url) }) { Text(stringResource(R.string.auth_terms_link)) } }
        legal?.privacyUrl?.let { url -> TextButton(onClick = { links.openUri(url) }) { Text(stringResource(R.string.auth_privacy_link)) } }
    }
}

@Composable
fun Field(
    value: String,
    onChange: (String) -> Unit,
    label: Int,
    error: String? = null,
    type: ContentType? = null,
    capitalization: KeyboardCapitalization = KeyboardCapitalization.None,
    keyboard: KeyboardType = KeyboardType.Text,
    lines: Int = 1,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(stringResource(label)) },
        isError = error != null,
        supportingText = error?.let { { Text(it) } },
        singleLine = lines == 1,
        maxLines = lines,
        keyboardOptions = KeyboardOptions(
            capitalization = capitalization,
            autoCorrectEnabled = capitalization != KeyboardCapitalization.None,
            keyboardType = keyboard,
            imeAction = if (lines == 1) ImeAction.Next else ImeAction.Default,
        ),
        shape = MaterialTheme.shapes.medium,
        modifier = Modifier.fillMaxWidth().semantics { if (type != null) contentType = type },
    )
}

@Composable
fun Password(
    value: String,
    onChange: (String) -> Unit,
    label: Int,
    type: ContentType,
    error: String? = null,
    hint: Boolean = false,
) {
    var visible by remember { mutableStateOf(false) }
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(stringResource(label)) },
        isError = error != null,
        supportingText = (error ?: if (hint) stringResource(R.string.auth_password_hint) else null)?.let { { Text(it) } },
        singleLine = true,
        visualTransformation = if (visible) VisualTransformation.None else PasswordVisualTransformation(),
        keyboardOptions = KeyboardOptions(autoCorrectEnabled = false, keyboardType = KeyboardType.Password, imeAction = ImeAction.Done),
        trailingIcon = {
            IconButton(onClick = { visible = !visible }) {
                Icon(
                    if (visible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                    stringResource(if (visible) R.string.hide_password else R.string.show_password),
                )
            }
        },
        shape = MaterialTheme.shapes.medium,
        modifier = Modifier.fillMaxWidth().semantics { contentType = type },
    )
}
