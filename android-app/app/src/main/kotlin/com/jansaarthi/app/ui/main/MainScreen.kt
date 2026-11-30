package com.jansaarthi.app.ui.main

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.navigation3.runtime.NavKey
import com.jansaarthi.app.data.ApplicationRecord
import com.jansaarthi.app.data.CivicCatalog
import com.jansaarthi.app.data.CivicService
import com.jansaarthi.app.data.JanSaarthiApiClient
import com.jansaarthi.app.data.LockCheckResult
import com.jansaarthi.app.ui.theme.JanSaarthiTheme
import com.jansaarthi.app.voice.AndroidVoiceEngine
import kotlinx.coroutines.launch

@Composable
fun MainScreen(
    onItemClick: (NavKey) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val voiceEngine = remember { AndroidVoiceEngine(context) }
    val apiClient = remember { JanSaarthiApiClient() }

    DisposableEffect(Unit) {
        onDispose { voiceEngine.release() }
    }

    JanSaarthiContent(
        voiceEngine = voiceEngine,
        apiClient = apiClient,
        modifier = modifier
    )
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun JanSaarthiContent(
    voiceEngine: AndroidVoiceEngine?,
    apiClient: JanSaarthiApiClient,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var step by remember { mutableIntStateOf(1) }
    var serverConnected by remember { mutableStateOf(false) }
    var serverUrlInput by remember { mutableStateOf(apiClient.baseUrl) }
    var showServerDialog by remember { mutableStateOf(false) }

    var selectedService by remember { mutableStateOf(CivicCatalog.services.first()) }
    var ambiguousMatches by remember { mutableStateOf<List<CivicService>>(emptyList()) }
    var spokenIntentText by remember { mutableStateOf("") }
    var statusMessage by remember { mutableStateOf("") }
    var listening by remember { mutableStateOf(false) }

    var aadhaarInput by remember { mutableStateOf("123456789012") }
    var applicantName by remember { mutableStateOf("Ramesh Kumar") }
    var applicantDob by remember { mutableStateOf("1961-04-12") }
    var verificationMethod by remember { mutableStateOf("Aadhaar OTP") }
    var requestKind by remember { mutableStateOf("NEW") }
    var existingRecord by remember { mutableStateOf<ApplicationRecord?>(null) }
    var lockConflictHolder by remember { mutableStateOf<String?>(null) }

    var showSahayakDialog by remember { mutableStateOf(false) }
    var sahayakPin by remember { mutableStateOf("") }

    var activeQuestionIndex by remember { mutableIntStateOf(0) }
    val fieldValues = remember { mutableStateMapOf<String, String>() }
    var submittedRecord by remember { mutableStateOf<ApplicationRecord?>(null) }

    var pendingVoiceCallback by remember { mutableStateOf<((String) -> Unit)?>(null) }

    val micPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        val callback = pendingVoiceCallback
        pendingVoiceCallback = null
        if (granted && callback != null) {
            listening = true
            voiceEngine?.startListening(
                onResult = { text ->
                    listening = false
                    callback(text)
                },
                onError = { err ->
                    listening = false
                    statusMessage = err
                    voiceEngine.speak(err)
                }
            )
        } else {
            statusMessage = "Microphone permission denied—use a Voice Preset or type below."
        }
    }

    LaunchedEffect(apiClient.baseUrl) {
        serverConnected = apiClient.checkHealth()
    }

    fun triggerVoiceCapture(onCaptured: (String) -> Unit) {
        statusMessage = ""
        val granted = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

        if (granted) {
            listening = true
            voiceEngine?.startListening(
                onResult = { text ->
                    listening = false
                    onCaptured(text)
                },
                onError = { err ->
                    listening = false
                    statusMessage = err
                    voiceEngine.speak(err)
                }
            )
        } else {
            pendingVoiceCallback = onCaptured
            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
        }
    }

    fun applyVoiceIntent(text: String) {
        spokenIntentText = text
        val matches = CivicCatalog.detectServices(text)
        when {
            matches.isEmpty() -> {
                ambiguousMatches = emptyList()
                val msg = "Samajh nahi aaya—kripya Birth, Death, Income, Residence, ya Ration Certificate ka naam bolein ya neeche card chunein."
                statusMessage = msg
                voiceEngine?.speak(msg)
            }
            matches.size > 1 -> {
                ambiguousMatches = matches
                val names = matches.joinToString(" ya ") { it.name }
                val msg = "Aapne ek se zyada seva boli hai ($names). Kripya neeche se sahi seva chunein."
                statusMessage = msg
                voiceEngine?.speak(msg)
            }
            else -> {
                ambiguousMatches = emptyList()
                val svc = matches.first()
                selectedService = svc
                statusMessage = ""
                voiceEngine?.speak("Aapka ${svc.name} ke liye ${svc.counter} lagega. Kripya apna Aadhaar batayein.")
                step = 2
            }
        }
    }

    fun verifyIdentity(method: String) {
        val clean = aadhaarInput.filter { it.isDigit() }
        if (clean.length != 12) {
            statusMessage = "Enter a valid 12-digit Aadhaar number (e.g. 123456789012)."
            return
        }
        statusMessage = ""
        verificationMethod = method
        scope.launch {
            when (val res = apiClient.acquireLock(clean, selectedService)) {
                is LockCheckResult.Conflict -> {
                    lockConflictHolder = res.holder
                    existingRecord = null
                }
                is LockCheckResult.Ready -> {
                    serverConnected = res.serverSynced
                    lockConflictHolder = null
                    applicantName = res.applicantName
                    applicantDob = res.dob
                    if (res.existingRecord != null) {
                        existingRecord = res.existingRecord
                        fieldValues.clear()
                        fieldValues.putAll(res.existingRecord.fields)
                        voiceEngine?.speak(
                            "Aapka purana ${selectedService.name} record mila hai. Kya aap renewal, correction ya reprint chahte hain?"
                        )
                    } else {
                        existingRecord = null
                        requestKind = "NEW"
                        fieldValues.clear()
                        activeQuestionIndex = 0
                        step = 3
                        voiceEngine?.speak(selectedService.questions.first().promptHi)
                    }
                }
            }
        }
    }

    Scaffold(
        modifier = modifier,
        topBar = {
            CenterAlignedTopAppBar(
                title = {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text("JanSaarthi", fontWeight = FontWeight.Bold)
                        Text(
                            text = if (serverConnected) "Synced: jansaarthi.gov.in" else "Offline Demo Mode",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (serverConnected) Color(0xFF86EFAC) else Color(0xFFFCD34D)
                        )
                    }
                },
                actions = {
                    TextButton(onClick = { showServerDialog = true }) {
                        Text("API", color = Color.White)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = Color(0xFF0F172A),
                    titleContentColor = Color.White
                )
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .padding(innerPadding)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("1. Voice", "2. Aadhaar", "3. Form", "4. Confirm", "5. Token").forEachIndexed { idx, label ->
                    FilterChip(
                        selected = step == idx + 1,
                        onClick = { if (idx + 1 < step) step = idx + 1 },
                        label = { Text(label) }
                    )
                }
            }

            if (statusMessage.isNotBlank()) {
                Surface(
                    color = Color(0xFFFEF3C7),
                    shape = RoundedCornerShape(10.dp),
                    border = BorderStroke(1.dp, Color(0xFFF59E0B)),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = statusMessage,
                        color = Color(0xFF92400E),
                        modifier = Modifier.padding(12.dp),
                        style = MaterialTheme.typography.bodySmall
                    )
                }
            }

            when (step) {
                1 -> {
                    Text(
                        "Speak in Hindi, Hinglish, or tap a civic service:",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.SemiBold
                    )

                    Button(
                        onClick = { triggerVoiceCapture(::applyVoiceIntent) },
                        modifier = Modifier.fillMaxWidth().height(54.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (listening) Color(0xFFDC2626) else Color(0xFF2563EB)
                        )
                    ) {
                        Text(if (listening) "Listening... Speak Now" else "Tap to Speak (Bolkar Batayein)")
                    }

                    OutlinedTextField(
                        value = spokenIntentText,
                        onValueChange = { spokenIntentText = it },
                        label = { Text("Or dictate with Voice / Type") },
                        placeholder = { Text("e.g. Mera income certificate banwana hai") },
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = {
                                if (spokenIntentText.isNotBlank()) applyVoiceIntent(spokenIntentText)
                            },
                            enabled = spokenIntentText.isNotBlank()
                        ) {
                            Text("Continue →")
                        }
                        OutlinedButton(onClick = {
                            val msg = "Shoor zyada hai, kripya mic ke paas dobara bolein."
                            statusMessage = msg
                            voiceEngine?.speak(msg)
                        }) {
                            Text("Simulate Noise")
                        }
                    }

                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        AssistChip(
                            onClick = { applyVoiceIntent("Mera aay praman patra banwana hai, counter 3 ne wapas bhej diya") },
                            label = { Text("Preset: Income (Hindi)") }
                        )
                        AssistChip(
                            onClick = { applyVoiceIntent("Ration card banwana hai") },
                            label = { Text("Preset: Ration Card") }
                        )
                        AssistChip(
                            onClick = { applyVoiceIntent("Residence certificate chahiye") },
                            label = { Text("Preset: Residence") }
                        )
                    }

                    if (ambiguousMatches.size > 1) {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color(0xFFE0F2FE)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Multiple services detected — pick one:", fontWeight = FontWeight.Bold)
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    ambiguousMatches.forEach { match ->
                                        Button(onClick = {
                                            ambiguousMatches = emptyList()
                                            selectedService = match
                                            statusMessage = ""
                                            voiceEngine?.speak("Aapka ${match.name} ke liye ${match.counter} lagega. Apna Aadhaar batayein.")
                                            step = 2
                                        }) {
                                            Text("${match.name} (${match.hindiName})")
                                        }
                                    }
                                }
                            }
                        }
                    }

                    CivicCatalog.services.forEach { svc ->
                        Card(
                            onClick = {
                                ambiguousMatches = emptyList()
                                selectedService = svc
                                statusMessage = ""
                                voiceEngine?.speak("${svc.name} chuna gaya. Apna Aadhaar batayein.")
                                step = 2
                            },
                            colors = CardDefaults.cardColors(containerColor = Color(0xFFF8FAFC)),
                            border = BorderStroke(1.dp, Color(0xFFE2E8F0)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Text("${svc.name} (${svc.hindiName})", fontWeight = FontWeight.Bold)
                                Text("${svc.department} · ${svc.counter}", style = MaterialTheme.typography.bodySmall, color = Color(0xFF475569))
                            }
                        }
                    }
                }

                2 -> {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFEFF6FF)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("${selectedService.name} — ${selectedService.counter}", fontWeight = FontWeight.Bold)
                            selectedService.checklist.forEach { Text("• $it", style = MaterialTheme.typography.bodySmall) }
                        }
                    }

                    OutlinedTextField(
                        value = aadhaarInput,
                        onValueChange = { aadhaarInput = it },
                        label = { Text("12-Digit Aadhaar (123456789012 = Ramesh)") },
                        modifier = Modifier.fillMaxWidth()
                    )

                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        AssistChip(onClick = { aadhaarInput = "123456789012" }, label = { Text("Ramesh (Existing)") })
                        AssistChip(onClick = { aadhaarInput = "987654321098" }, label = { Text("Kamla (No Phone)") })
                        AssistChip(onClick = { aadhaarInput = "555566667777" }, label = { Text("Suresh (New)") })
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                        Button(onClick = { verifyIdentity("Aadhaar OTP") }, modifier = Modifier.weight(1f)) {
                            Text("Verify Aadhaar")
                        }
                        OutlinedButton(onClick = { showSahayakDialog = true }, modifier = Modifier.weight(1f)) {
                            Text("Sahayak Override")
                        }
                    }

                    if (lockConflictHolder != null) {
                        Surface(
                            color = Color(0xFFFEE2E2),
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(1.dp, Color(0xFFEF4444)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                "Active session in progress at $lockConflictHolder. Duplicate edits blocked.",
                                color = Color(0xFF991B1B),
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }

                    existingRecord?.let { rec ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color(0xFFE0F2FE)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Existing Record Found: Token #${rec.token} (${rec.status})", fontWeight = FontWeight.Bold)
                                Text("Applicant: ${rec.applicantName} (${rec.maskedAadhaar})")
                                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(onClick = { requestKind = "RENEWAL"; step = 3 }) { Text("Renewal") }
                                    OutlinedButton(onClick = { requestKind = "CORRECTION"; step = 3 }) { Text("Correction") }
                                    OutlinedButton(onClick = { submittedRecord = rec; step = 5 }) { Text("Reprint Slip") }
                                }
                            }
                        }
                    }
                }

                3 -> {
                    val currentQ = selectedService.questions[activeQuestionIndex]
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFEFF6FF)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Question ${activeQuestionIndex + 1}/${selectedService.questions.size}: ${currentQ.label}", fontWeight = FontWeight.Bold)
                            Text("“${currentQ.promptHi}”")
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = {
                                    triggerVoiceCapture { ans ->
                                        fieldValues[currentQ.key] = ans
                                        if (activeQuestionIndex + 1 < selectedService.questions.size) {
                                            activeQuestionIndex += 1
                                            voiceEngine?.speak(selectedService.questions[activeQuestionIndex].promptHi)
                                        }
                                    }
                                }) {
                                    Text(if (listening) "Listening..." else "Speak Answer")
                                }
                                OutlinedButton(onClick = {
                                    fieldValues[currentQ.key] = currentQ.sampleSpeech
                                    if (activeQuestionIndex + 1 < selectedService.questions.size) {
                                        activeQuestionIndex += 1
                                        voiceEngine?.speak(selectedService.questions[activeQuestionIndex].promptHi)
                                    }
                                }) {
                                    Text("Sample: ${currentQ.sampleSpeech}")
                                }
                            }
                        }
                    }

                    selectedService.questions.forEach { q ->
                        OutlinedTextField(
                            value = fieldValues[q.key].orEmpty(),
                            onValueChange = { fieldValues[q.key] = it },
                            label = { Text(q.label) },
                            placeholder = { Text(q.placeholder) },
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Button(
                        onClick = {
                            val village = fieldValues["village"] ?: "Rampur"
                            voiceEngine?.speak("Maine naam $applicantName aur gaon $village likha hai. Kya yeh sahi hai?")
                            step = 4
                        },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text("Read Back & Confirm →")
                    }
                }

                4 -> {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFF8FAFC)),
                        border = BorderStroke(1.dp, Color(0xFF2563EB)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Voice Read-Back Confirmation", fontWeight = FontWeight.Bold)
                            Text("Name (from Aadhaar): $applicantName · DOB: $applicantDob")
                            Text("Service: ${selectedService.name} ($requestKind)")
                            selectedService.questions.forEach { q ->
                                Text("${q.label}: ${fieldValues[q.key].orEmpty().ifBlank { "—" }}")
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(onClick = {
                                    scope.launch {
                                        val (record, synced) = apiClient.submitApplication(
                                            aadhaar = aadhaarInput,
                                            service = selectedService,
                                            applicantName = applicantName,
                                            dob = applicantDob,
                                            verificationMethod = verificationMethod,
                                            requestKind = requestKind,
                                            fields = fieldValues.toMap()
                                        )
                                        serverConnected = synced
                                        submittedRecord = record
                                        step = 5
                                        val digitsSpoken = record.token.toCharArray().joinToString("-")
                                        voiceEngine?.speak("Aapka code hai $digitsSpoken")
                                    }
                                }) {
                                    Text("Haan, Sahi Hai (Generate Token)")
                                }
                                OutlinedButton(onClick = { step = 3 }) {
                                    Text("Edit")
                                }
                            }
                        }
                    }
                }

                5 -> {
                    submittedRecord?.let { rec ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color.White),
                            border = BorderStroke(2.dp, Color(0xFF0F172A)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(
                                modifier = Modifier.padding(20.dp).fillMaxWidth(),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text("VERIFIED TOKEN SLIP", style = MaterialTheme.typography.labelMedium, color = Color(0xFF1D4ED8))
                                Text(rec.serviceName, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                                Text(rec.token, fontWeight = FontWeight.ExtraBold, fontSize = 36.sp, color = Color(0xFF1D4ED8), letterSpacing = 4.sp)
                                Text("Applicant: ${rec.applicantName} (${rec.maskedAadhaar})")
                                Text("Department: ${rec.department} · ${rec.counter}")
                                Text("Representative Code: ${rec.repCode}", fontWeight = FontWeight.SemiBold)
                                Text(
                                    if (serverConnected) "Synced live to jansaarthi.gov.in/desk — enter ${rec.token} on Desk Portal!"
                                    else "Saved locally (Start server/Docker for live Desk Portal sync).",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFF475569)
                                )
                                Button(onClick = {
                                    step = 1
                                    spokenIntentText = ""
                                    submittedRecord = null
                                    existingRecord = null
                                }) {
                                    Text("Start New Session")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showSahayakDialog) {
        AlertDialog(
            onDismissRequest = { showSahayakDialog = false },
            title = { Text("Sahayak Staff Override") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Check physical ID (Aadhaar / Voter ID / Ration Card) and enter Staff PIN (demo: 1234).")
                    OutlinedTextField(
                        value = sahayakPin,
                        onValueChange = { sahayakPin = it },
                        label = { Text("Staff PIN") }
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (sahayakPin.trim() == "1234") {
                        showSahayakDialog = false
                        sahayakPin = ""
                        verifyIdentity("Sahayak Staff Override")
                    } else {
                        statusMessage = "Invalid Sahayak PIN (use 1234)."
                    }
                }) {
                    Text("Confirm Override")
                }
            },
            dismissButton = {
                TextButton(onClick = { showSahayakDialog = false }) { Text("Cancel") }
            }
        )
    }

    if (showServerDialog) {
        AlertDialog(
            onDismissRequest = { showServerDialog = false },
            title = { Text("Shared Docker / Server URL") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Use http://10.0.2.2:3000 on Android Emulator, or your PC LAN IP on a physical phone.")
                    OutlinedTextField(
                        value = serverUrlInput,
                        onValueChange = { serverUrlInput = it },
                        label = { Text("API Base URL") }
                    )
                }
            },
            confirmButton = {
                Button(onClick = {
                    apiClient.baseUrl = serverUrlInput.trim()
                    showServerDialog = false
                    scope.launch { serverConnected = apiClient.checkHealth() }
                }) {
                    Text("Save & Test")
                }
            },
            dismissButton = {
                TextButton(onClick = { showServerDialog = false }) { Text("Close") }
            }
        )
    }
}

@Preview(showBackground = true, showSystemUi = true)
@Composable
fun JanSaarthiPreview() {
    JanSaarthiTheme {
        JanSaarthiContent(
            voiceEngine = null,
            apiClient = JanSaarthiApiClient()
        )
    }
}
