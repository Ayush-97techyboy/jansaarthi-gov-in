package com.jansaarthi.app.ui.main

import androidx.activity.ComponentActivity
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import com.jansaarthi.app.data.JanSaarthiApiClient
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/** UI tests for [com.jansaarthi.app.ui.main.JanSaarthiContent]. */
class MainScreenTest {

  @get:Rule val composeTestRule = createAndroidComposeRule<ComponentActivity>()

  @Before
  fun setup() {
    composeTestRule.setContent {
      JanSaarthiContent(
        voiceEngine = null,
        apiClient = JanSaarthiApiClient()
      )
    }
  }

  @Test
  fun serviceTiles_exist() {
    composeTestRule.onNodeWithText("JanSaarthi").assertExists()
    composeTestRule.onNodeWithText("Tap to Speak (Bolkar Batayein)").assertExists()
  }
}
